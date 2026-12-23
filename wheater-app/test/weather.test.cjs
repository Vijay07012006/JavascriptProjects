const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '../js/scripit.js'), 'utf8');
const place = { name: 'Lucknow', latitude: 26.85, longitude: 80.95, country: 'India' };
const current = { temperature_2m: 24.5, relative_humidity_2m: 75, wind_speed_10m: 15, weather_code: 0 };

function setup(replies, input = 'Lucknow') {
    const ids = ['city', 'status', 'cn', 'temp', 'windspeed', 'humidity', 'img-data', 'weather-form'];
    const nodes = Object.fromEntries(ids.map(id => [id, {
        textContent: '', hidden: true, addEventListener(name, fn) { this.listener = fn; },
        set innerHTML(value) { throw new Error('unsafe HTML write'); }
    }]));
    nodes.city.value = input;
    const urls = [];
    const ctx = vm.createContext({
        URLSearchParams, AbortSignal,
        document: { getElementById: id => nodes[id] },
        fetch: async (url, options) => {
            urls.push({ url: new URL(url), options });
            const r = replies.shift();
            if (r instanceof Error) throw r;
            return { ok: r !== null, json: async () => r };
        }
    });
    vm.runInContext(code, ctx);
    return { nodes, urls, run: () => vm.runInContext('ch()', ctx) };
}
test('form submit handler prevents page navigation', () => {
    const h = setup([], '');
    let prevented = false;
    h.nodes['weather-form'].listener({ preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.match(h.nodes.status.textContent, /Enter a city/);
});
test('happy path requests fixed keyless endpoints and renders four fields', async () => {
    const h = setup([{ results: [place] }, { current }], ' Lucknow & district ');
    await h.run();
    assert.equal(h.urls.length, 2);
    assert.equal(h.urls[0].url.origin, 'https://geocoding-api.open-meteo.com');
    assert.equal(h.urls[0].url.searchParams.get('name'), 'Lucknow & district');
    assert.equal(h.urls[1].url.origin, 'https://api.open-meteo.com');
    assert.equal(h.urls[1].url.searchParams.get('latitude'), '26.85');
    assert.equal(h.urls[1].url.searchParams.get('wind_speed_unit'), 'kmh');
    for (const { url, options } of h.urls) {
        assert.equal(url.searchParams.has('appid'), false);
        assert.equal(url.searchParams.has('apikey'), false);
        assert.equal(options.credentials, 'omit');
    }
    assert.equal(h.nodes.cn.textContent, 'Lucknow, India');
    assert.equal(h.nodes.temp.textContent, '24.5 °C');
    assert.equal(h.nodes.windspeed.textContent, 'Wind: 15 km/h');
    assert.equal(h.nodes.humidity.textContent, 'Humidity: 75 %');
    assert.equal(h.nodes['img-data'].src, './images/clear.png');
    assert.equal(h.nodes['img-data'].hidden, false);
});
test('provider location text cannot become HTML', async () => {
    const h = setup([{ results: [{ ...place, name: '<img src=x onerror=alert(1)>' }] }, { current }]);
    await h.run();
    assert.equal(h.nodes.cn.textContent, '<img src=x onerror=alert(1)>, India');
});
for (const [name, replies, input, expected, calls] of [
    ['empty search', [], ' ', /Enter a city/, 0],
    ['oversized search', [], 'x'.repeat(101), /Enter a city/, 0],
    ['missing results', [{}], 'abc', /City not found/, 1],
    ['empty results', [{ results: [] }], 'abc', /City not found/, 1],
    ['malformed coordinates', [{ results: [{ ...place, latitude: 99 }] }], 'abc', /unavailable/, 1],
    ['malformed matches', [{ results: 'unexpected' }], 'abc', /unavailable/, 1],
    ['HTTP failure', [null], 'abc', /unavailable/, 1],
    ['network failure', [new Error('secret internal information')], 'abc', /unavailable/, 1],
    ['malformed forecast', [{ results: [place] }, {}], 'abc', /unavailable/, 2],
    ['invalid humidity', [{ results: [place] }, { current: { ...current, relative_humidity_2m: 101 } }], 'abc', /unavailable/, 2],
    ['unknown weather code', [{ results: [place] }, { current: { ...current, weather_code: 999 } }], 'abc', /unavailable/, 2],
]) {
    test(name, async () => {
        const h = setup(replies, input);
        await h.run();
        assert.match(h.nodes.status.textContent, expected);
        assert.equal(h.urls.length, calls);
        assert.equal(h.nodes['img-data'].hidden, true);
        assert.equal(h.nodes.cn.textContent, '');
        assert.doesNotMatch(h.nodes.status.textContent, /secret internal/);
    });
}
test('superseded request cannot overwrite latest search', async () => {
    const h = setup([{ results: [place] }]);
    const old = h.run();
    h.nodes.city.value = '';
    await h.run();
    await old;
    assert.equal(h.urls.length, 1);
    assert.match(h.nodes.status.textContent, /Enter a city/);
});
