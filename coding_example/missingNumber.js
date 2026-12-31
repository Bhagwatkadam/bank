const arr = [1, 2, 3, 5, 6];
let missingNumber;
for(let i=1; i <= arr.length-1; i++){
    if(!arr.includes(i)){
        missingNumber = i;
    }
}
console.log("missingNumber", missingNumber);

const n = arr.length + 1;
const total = (n * (n + 1)) / 2; // 6*7/2
const sum = arr.reduce((acc, num) => acc + num, 0);
const missing = total - sum;
console.log(missing); // 