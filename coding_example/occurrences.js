const str = "javascript";
const result ={};
for(let char of str){
    result[char] = (result[char] || 0)+1
}
console.log(result);
let a=1;
for(let key in result){
    if(key =='a'){
     a++;   
    }
}
console.log("a got times", a);
