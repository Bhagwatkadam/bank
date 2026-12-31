let arr = [10, 20, 40, 30, 35, 40, 15];
const result = [...new Set(arr)].sort((a, b) => b - a)[1];
//const result  =[...new Set(arr)];
console.log(result);
// 
function find2Last(arr){
    let fBig = -Infinity;
    let sBig = -Infinity;
    for(let i=0; i < arr.length; i++){
        if(arr[i] > fBig){
            fBig = arr[i];
        } else if(arr[i] > sBig && arr[i] < fBig){
            sBig=arr[i];
        }
    }
    console.log("fBig",fBig);
    console.log("sBig",sBig);
}
find2Last(arr);
