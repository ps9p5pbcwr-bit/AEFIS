// Static JSON seed; changes remain in this browser only.
(async function(){
  try {
    if(localStorage.getItem('householdHubRecords')===null){
      const response=await fetch('./households.json');
      if(!response.ok) throw new Error('JSON unavailable');
      const records=await response.json();
      if(!Array.isArray(records)) throw new Error('Invalid JSON');
      localStorage.setItem('householdHubRecords',JSON.stringify(records));
    }
  } catch(error){console.warn('Starting with local or empty demo data',error);}
  for(const src of ['address.js','script.js','webcam.js','extras.js','validation.js','floating-actions.js']){
    await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=reject;document.body.appendChild(script);});
  }
})().catch(error=>console.error('AEFIS startup failed',error));
