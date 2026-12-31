//Find duplicate and uniq numbers 
const arr = [1, 2, 3, 2, 3, 2, 4, 3, 5, 4, 6, 7, 8, 9];
let uniq = [];
let dup = [];
for (let item of arr) {
    if (!uniq.includes(item)) {
        uniq.push(item);
    } else if (!dup.includes(item)) {
        dup.push(item);
    }
}
console.log("dup", dup);
console.log("uniq", uniq);

// const result = arr.filter((item, index) =>
//     arr.indexOf(item) !== index
// );

const resultDup = arr.filter((item, index) => arr.indexOf(item) !== index);
const resultUniq = arr.filter((item, index) => arr.indexOf(item) == index);
console.log("resultDup", [...new Set(resultDup)]);
console.log("resultUniq", [...new Set(resultUniq)]);
