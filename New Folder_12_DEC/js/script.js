
// // setInterval(fun, 1000);
// setTimeout(()=>{
//     console.log("Hello World");
// }, 2000);

// console.log("This is after the function call");

// async function fun(){
//     for (let i = 0; i < 50; i++) {
//         console.log(i);
//     }
// }
// fun();

// document.write("Hello World");
// document.write("<br>Welcome to JavaScript");
// document.write("<br>Have a great day!");
// document.write("<br>Enjoy coding!");
// document.write("<br>Keep learning new things!");

let p = new Promise((resolve, reject) => {
  let success = true;

  if (success) resolve("Data Loaded");
  else reject("Error occurred");
});

p.then(result => console.log(result))
 .catch(error => console.log(error));

 