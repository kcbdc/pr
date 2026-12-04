(function(){'use strict';
const base=new URL('../models/',document.currentScript.src);let pending=null,models=null;
window.loadVillageModels=function(){if(models)return Promise.resolve(models);if(pending)return pending;
window.V92_MODELS={};pending=(async()=>{try{for(let i=1;i<=5;i++){await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=new URL('model-pack-'+i+'.js',base).href;let done=false;const finish=err=>{if(done)return;done=true;clearTimeout(timer);s.onload=s.onerror=null;if(err){s.remove();reject(err)}else{s.remove();resolve()}};const timer=setTimeout(()=>finish(new Error('모델팩 '+i+' 로딩 시간 초과')),15000);s.onload=()=>finish();s.onerror=()=>finish(new Error('모델팩 '+i+' 로딩 실패'));document.head.append(s);});}const result=window.V92_MODELS;if(!result||!result.project_01||!result.project_15)throw new Error('모델팩 데이터 불완전');models=result;return models;}finally{delete window.V92_MODELS;pending=null;}})();return pending;};
})();
