const nums1 = [1, 2];
const nums2 = [3, 4];
const combined = [...nums1, ...nums2]; // [1, 2, 3, 4]

const user = { name: "Alex", role: "User" };
const updatedUser = { ...user, role: "Admin" }; // { name: "Alex", role: "Admin" }



setTimeout(() => {
  console.log("this is the first message");
}, 5000);
setTimeout(() => {
  console.log("this is the second message");
}, 3000);
setTimeout(() => {
  console.log("this is the third message");
}, 1000);


let count = 10

function countDown(){

console.log(count)
count--;
if (count<0){
    clearInterval(timeId); // Stops the loop when done
        console.log("Finished!");
}


}


let timeId = setInterval(countDown,1000)