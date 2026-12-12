// Local prototype: synchronous requests preserve the existing storage API semantics.
const databaseStorage=(()=>{
 function request(method,data){const x=new XMLHttpRequest();x.open(method,'/api/storage',false);if(data)x.setRequestHeader('Content-Type','application/json');x.send(data?JSON.stringify(data):null);if(x.status!==200)throw Error('Database request failed: '+x.status);return JSON.parse(x.responseText);}
 let cache;try{cache=request('GET')}catch(e){alert('Start AEFIS using START_AEFIS.bat. Database unavailable.');throw e;}
 return {getItem(k){return Object.prototype.hasOwnProperty.call(cache,k)?cache[k]:null},setItem(k,v){v=String(v);try{request('POST',{key:k,value:v});cache[k]=v}catch(e){alert('Database save failed. Your latest change may not have been saved. Reload before continuing.');throw e;}}};
})();
