let str ='Bhagwat';
let s=str.split('').reverse().join('');
console.log(s);
let revStr='';
for(let char of str){
    revStr = char+revStr;
}
console.log(revStr)
 let withLoop='';
for(let char = str.length-1; char >=0; char--){
    withLoop+=str[char];
}
console.log('withLoop',withLoop);