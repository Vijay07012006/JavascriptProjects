# Synchronous JS --> When code executed in the blocking way is called synchronous way.

# Asyncronous JS --> When code not executed in the blocking way or code executed in the non-blocking way is called Asynchronous way.

        callStack(main Thread)
                   |
                   ^
                Event Loop
                   |
                   ^
Callback Queue                  Microtaks
  (macrotask)                    [Promises, Async]

# promises --> Promises is a object that is executed in the asynchronous way.
                (Promise ek object hota hai jo future me mile result ko represent karta hai.)
Promise ke 3 states:
1.Pending → Result abhi nahi aaya
2.Fulfilled → Success
3.Rejected → Error