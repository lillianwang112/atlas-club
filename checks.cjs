const fs=require('fs'),vm=require('vm'),assert=require('assert');
const base=__dirname+'/docs/';const data=JSON.parse(fs.readFileSync(base+'countries.json'));const src=fs.readFileSync(base+'app.js','utf8').replace(/init\(\);\s*$/,'');const ctx=vm.createContext({console,localStorage:{getItem:()=>null},d3:{zoomIdentity:{}},document:{querySelector:()=>({}),querySelectorAll:()=>[]},Intl,Date});vm.runInContext(fs.readFileSync(base+'geography.js','utf8'),ctx);vm.runInContext(fs.readFileSync(base+'recall.js','utf8'),ctx);vm.runInContext(fs.readFileSync(base+'admin.js','utf8'),ctx);vm.runInContext(fs.readFileSync(base+'extensions.js','utf8'),ctx);vm.runInContext(fs.readFileSync(base+'flashcards.js','utf8'),ctx);vm.runInContext(fs.readFileSync(base+'outlines.js','utf8'),ctx);vm.runInContext(fs.readFileSync(base+'regions.js','utf8'),ctx);vm.runInContext(fs.readFileSync(base+'appearance.js','utf8'),ctx);vm.runInContext(fs.readFileSync(base+'pronunciation.js','utf8'),ctx);vm.runInContext(fs.readFileSync(base+'naming.js','utf8'),ctx);vm.runInContext(fs.readFileSync(base+'study.js','utf8'),ctx);vm.runInContext(fs.readFileSync(base+'map-controls.js','utf8'),ctx);vm.runInContext(src,ctx);vm.runInContext(`countries=${JSON.stringify(data)};byCode=Object.fromEntries(countries.map(c=>[c.code,c]));byID=Object.fromEntries(countries.map(c=>[String(+c.id),c]));`,ctx);
assert.equal(data.length,195);assert.equal(new Set(data.map(c=>c.code)).size,195);assert.equal(data.filter(c=>c.group==='Middle East').length,17);
for(const c of data){assert(c.capital.length&&c.languages.length,c.name);assert(fs.existsSync(base+`flags/${c.iso.toLowerCase()}.svg`),c.name+' flag');for(const b of c.borders)assert(data.some(c=>c.code===b),c.name+' neighbor '+b)}
let n=0;for(let pass=0;pass<5;pass++)for(const c of data)for(const t of ['map','flag','capital','border','language','region','trivia']){const q=vm.runInContext(`makeQuestion(byCode['${c.code}'],'${t}')`,ctx);assert(q.prompt&&q.explanation,c.name+' '+t);if(t!=='map'){assert(q.choices.includes(q.correct));assert.equal(new Set(q.choices).size,q.choices.length);assert.equal(q.choices.length,4,`${c.name} ${t}: ${q.choices}`)}if(t==='border'&&c.borders.length){const legal=c.borders.map(k=>data.find(d=>d.code===k).name);assert.equal(q.choices.filter(x=>legal.includes(x)).length,1)}n++}
console.log(`PASS: 195 country profiles and flags; 17 Middle East countries; ${n} generated question checks.`);

vm.runInContext('buildRecallIndex()',ctx);
const classify=(text,ids,target=null,found=[])=>vm.runInContext(`classifyRecall(${JSON.stringify(text)},${JSON.stringify(ids)},${JSON.stringify(target)},${JSON.stringify(found)})`,ctx);
const me=data.filter(c=>c.group==='Middle East').map(c=>c.code),all=data.map(c=>c.code);
assert.equal(classify('Ir',me).kind,'partial');
assert.equal(classify('Iran',me).code,'IRN');
assert.equal(classify('iraq',me).code,'IRQ');
assert.equal(classify('U.A.E.',me).code,'ARE');
assert.equal(classify('Turkey',me).code,'TUR');
assert.equal(classify('Türkiye',me).code,'TUR');
assert.equal(classify('France',me).kind,'outside');
assert.equal(classify('Iran',me,null,['IRN']).kind,'duplicate');
assert.equal(classify('Jordan',me,'IRQ').kind,'wrong-location');
assert.equal(classify('Iraq',me,'IRQ').kind,'valid');
assert.equal(classify('Congo',all).kind,'ambiguous');
assert.equal(classify('Korea',all).kind,'ambiguous');
assert.equal(classify('DRC',all).code,'COD');
assert.equal(classify('Ivory Coast',all).code,'CIV');
assert.equal(classify('Côte d’Ivoire',all).code,'CIV');
assert.equal(classify('New Zeland',all).kind,'unknown');
assert.equal(classify('Niger',all).code,'NER');assert.equal(classify('Nigeria',all).code,'NGA');
assert.equal(classify('<script>alert(1)</script>',all).kind,'unknown');
for(const c of data){const res=classify(c.name,all);if(c.name==='Congo')assert.equal(res.kind,'ambiguous');else assert.equal(res.code,c.code,'Recall common name: '+c.name)}
vm.runInContext(`recallState={targets:countries.filter(c=>c.group==='Middle East'),found:[],target:null}`,ctx);
assert.equal(vm.runInContext("recallSuggestions('Jordon')[0].code",ctx),'JOR');
const geo=JSON.parse(fs.readFileSync(base+'geography.json'));
assert.equal(geo.filter(f=>f.type==='Ocean').length,5);
assert.equal(geo.length,new Set(geo.map(f=>f.id)).size);
assert(geo.some(f=>f.id==='hormuz'&&f.type==='Strait'));
for(const f of geo){assert(f.point[0]>=-180&&f.point[0]<=180&&f.point[1]>=-90&&f.point[1]<=90);assert(f.description&&f.name&&f.type);for(const code of f.near)assert(data.some(c=>c.code===code),'Feature country '+f.id+' '+code)}
console.log('PASS: all 195 recall names; aliases, accents, ambiguity, duplicate, outside-region, selected-outline, spelling, and Niger/Nigeria cases; '+geo.length+' physical features including five oceans.');

const packs=JSON.parse(fs.readFileSync(base+'admin.json')),statistics=JSON.parse(fs.readFileSync(base+'statistics.json'));
vm.runInContext(`adminPacks=${JSON.stringify(packs)};countryStatistics=${JSON.stringify(statistics.countries)};geoFeatures=${JSON.stringify(JSON.parse(fs.readFileSync(base+'geography.json')))};`,ctx);
assert.deepEqual(packs.map(p=>p.units.length),[51,33,13,8,36,27,16,47]);assert.equal(packs.flatMap(p=>p.units).length,231);
for(const p of packs){assert.equal(new Set(p.units.map(u=>u.id)).size,p.units.length);for(const u of p.units){assert(u.capital&&u.capitalPoint&&u.geometry,u.id);const q=vm.runInContext(`makeAdminQuestion(adminPacks.find(p=>p.code==='${p.code}').units.find(u=>u.id==='${u.id}'),'capital',adminPacks.find(p=>p.code==='${p.code}').units)`,ctx);if(q.type==='capital'){assert.equal(q.choices.length,4,u.id);assert.equal(new Set(q.choices).size,4);assert(q.choices.includes(u.capital))}}}
assert.equal(statistics.countries.USA.population.year,2024);assert.equal(statistics.countries.USA.landArea.year,2023);
let nq=0;for(let pass=0;pass<4;pass++)for(const c of data)for(const mode of ['population','landarea','compare']){const q=vm.runInContext(`makeStatisticsQuestion(byCode['${c.code}'],'${mode}')`,ctx);assert.equal(new Set(q.choices).size,4,c.name+' '+mode);assert(q.choices.includes(q.correct));if(q.type!=='flag'){assert(q.explanation.includes('World Bank'));assert(q.explanation.includes(mode==='landarea'?'2023':mode==='population'?'2024':(q.variant==='population'?'2024':'2023')))}nq++}
assert.equal(vm.runInContext("searchAnywhere('Red Sea')[0].id",ctx),'red');assert.equal(vm.runInContext("searchAnywhere('California')[0].id",ctx),'USA-CA');assert.equal(vm.runInContext("searchAnywhere('内蒙古自治区')[0].kind",ctx),'division');
vm.runInContext(`adminState={pack:adminPacks.find(p=>p.code==='CHN'),recall:{kind:'capital',found:[],target:null}}`,ctx);assert.equal(vm.runInContext("classifyAdminRecall('Jinan').u.id",ctx),'CHN-SD');
vm.runInContext(`adminState={pack:adminPacks.find(p=>p.code==='IND'),recall:{kind:'capital',found:[],target:null}}`,ctx);assert.equal(vm.runInContext("classifyAdminRecall('Chandigarh').kind",ctx),'ambiguous');vm.runInContext("adminState.recall.target='IND-PB'",ctx);assert.equal(vm.runInContext("classifyAdminRecall('Chandigarh').u.id",ctx),'IND-PB');
assert(JSON.parse(fs.readFileSync(base+'geography.json')).find(f=>f.id==='red').highlightGeometry);
console.log('PASS: 231 divisions and capital question choices, global search, shared-capital ambiguity, and '+nq+' numerical question checks.');

vm.runInContext(fs.readFileSync(base+'vendor/d3.min.js','utf8'),ctx);
vm.runInContext(`for(const pack of adminPacks){const fc={type:'FeatureCollection',features:pack.units.map(u=>({type:'Feature',geometry:u.geometry}))};const p=(pack.code==='USA'?d3.geoAlbersUsa():d3.geoMercator()).fitExtent([[55,35],[945,545]],fc);const path=d3.geoPath(p);for(const u of pack.units){const d=path({type:'Feature',geometry:u.geometry});if(!d||d.includes('NaN'))throw Error('Invalid projected boundary '+u.id);const point=p(u.capitalPoint);if(!point||!point.every(Number.isFinite))throw Error('Invalid capital point '+u.id)}}`,ctx);
console.log('PASS: projected boundaries and capital coordinates for all 231 divisions, including US insets.');

vm.runInContext('buildRecallIndex()',ctx);
for(const deck of ['flags','capitals','reverseCapitals','regions','languages','neighbors','currencies','terms']){
 const cards=vm.runInContext(`buildFlashCards('${deck}','World')`,ctx);assert(cards.length>0,deck);assert.equal(new Set(cards.map(c=>c.key)).size,cards.length,deck+' unique keys');for(const c of cards){assert(c.answer&&c.prompt&&c.answers.length,c.key);assert(c.answers.some(a=>vm.runInContext(`flashAnswerMatch(${JSON.stringify(c)},${JSON.stringify(a)})`,ctx)),c.key+' accepted answer');assert.equal(vm.runInContext(`flashAnswerMatch(${JSON.stringify(c)},'zzzznotacountry')`,ctx),false)}
}
assert.equal(vm.runInContext("buildFlashCards('flags','World').length",ctx),195);
assert.equal(vm.runInContext("buildFlashCards('flags','Middle East').length",ctx),17);
assert.equal(vm.runInContext("buildFlashCards('reverseCapitals','World').length",ctx),185);
assert.equal(vm.runInContext("buildFlashCards('regionalCapitals','World','CHN').length",ctx),33);
for(const p of packs){const cards=vm.runInContext(`buildFlashCards('regionalCapitals','World','${p.code}')`,ctx);assert.equal(cards.length,p.units.length);for(const c of cards)assert(vm.runInContext(`flashAnswerMatch(${JSON.stringify(c)},${JSON.stringify(c.answers[0])})`,ctx),c.key)}
for(const [deck,code,value] of [['flags','TUR','Turkey'],['flags','TUR','Türkiye'],['flags','ARE','UAE'],['capitals','FRA','PARIS'],['capitals','CZE','Prague'],['capitals','BOL','La Paz'],['capitals','NLD','The Hague'],['capitals','PSE','Ramallah'],['capitals','NRU','Yaren'],['neighbors','USA','Canada'],['languages','CHN','Mandarin'],['currencies','USA','USD']])assert(vm.runInContext(`flashAnswerMatch(buildFlashCards('${deck}','World').find(c=>c.country==='${code}'),${JSON.stringify(value)})`,ctx),deck+' '+code+' '+value);
assert.equal(vm.runInContext("flashAnswerMatch(buildFlashCards('flags','World').find(c=>c.country==='NGA'),'Niger')",ctx),false);
assert.equal(vm.runInContext("flashAnswerMatch(buildFlashCards('flags','World').find(c=>c.country==='COG'),'Congo')",ctx),false);
assert(vm.runInContext("flashAnswerMatch(buildFlashCards('flags','World').find(c=>c.country==='COG'),'Republic of the Congo')",ctx));
vm.runInContext("progress.flashcards={preferences:{},cards:{'flags:JOR':{saved:true,status:'again'}}}",ctx);assert.equal(vm.runInContext("filteredFlashCards(buildFlashCards('flags','World'),'practice').length",ctx),1);assert.equal(vm.runInContext("filteredFlashCards(buildFlashCards('flags','World'),'saved').length",ctx),1);
console.log('PASS: nine flashcard decks, 195 flag cards, 231 regional capitals, alternate names, accepted multiple answers, wrong-answer rejection, and practice/saved filters.');

const outlineData=JSON.parse(fs.readFileSync(base+'country-outlines.json'));
assert.equal(outlineData.features.length,58);assert.equal(new Set(outlineData.features.map(f=>f.properties.code)).size,58);
vm.runInContext(`initializeCountryOutlines(${JSON.stringify(outlineData)});projection=d3.geoNaturalEarth1().fitExtent([[30,20],[970,550]],{type:'Sphere'});path=d3.geoPath(projection).digits(6);`,ctx);
for(const f of outlineData.features){assert(data.some(c=>c.code===f.properties.code));const info=vm.runInContext(`outlineTransformFor('${f.properties.code}')`,ctx);assert(info.k>=1&&info.k<=60000);const [[x0,y0],[x1,y1]]=info.bounds;const projectedWidth=(x1-x0)*info.k,projectedHeight=(y1-y0)*info.k;assert(projectedWidth<=721&&projectedHeight<=418,f.properties.code+' fit');assert(Math.max(projectedWidth,projectedHeight)>150,f.properties.code+' visible outline');const d=vm.runInContext(`path(detailedCountries.get('${f.properties.code}'))`,ctx);assert(d&&!d.includes('NaN'),f.properties.code+' valid path')}
for(const code of ['BHR','MCO','VAT','SMR','SGP','MLT','NRU','TUV']){assert(outlineData.features.some(f=>f.properties.code===code));assert(vm.runInContext(`countryShapeScreenSize('${code}',outlineTransformFor('${code}').k)`,ctx)>=16,code+' no locator masking at close-up')}
assert(vm.runInContext("outlineTransformFor('BHR').k>35",ctx));assert(vm.runInContext("outlineTransformFor('VAT').k>1000",ctx));
console.log('PASS: detailed polygons and readable close-up fits for all 58 small countries, including Bahrain, Monaco, Vatican City and island states.');

const continentCounts={'Africa':54,'Europe':45,'Asia':47,'North America':23,'South America':12,'Oceania':14};
for(const [scope,count] of Object.entries(continentCounts)){assert.equal(vm.runInContext(`countries.filter(c=>countryInScope(c,'${scope}')).length`,ctx),count,scope);assert.equal(vm.runInContext(`flashCountryPool('${scope}').length`,ctx),count,scope+' flashcards')}
assert.equal(Object.values(continentCounts).reduce((a,b)=>a+b,0),195);
assert(vm.runInContext("countryInScope(byCode.CUB,'North America')&&countryInScope(byCode.GTM,'North America')&&countryInScope(byCode.CAN,'North America')",ctx));assert(!vm.runInContext("countryInScope(byCode.BRA,'North America')",ctx));
assert.equal(vm.runInContext("countries.filter(c=>countryInScope(c,'US, Canada & Mexico')).length",ctx),3);
assert.equal(vm.runInContext("countries.filter(c=>countryInScope(c,'Middle East')).length",ctx),17);
assert.equal(vm.runInContext("countries.filter(c=>countryInScope(c,'Southern Africa')).length",ctx),5);
for(const id of ['suez','panama']){const f=JSON.parse(fs.readFileSync(base+'geography.json')).find(f=>f.id===id);assert(f.renderAsLine&&f.geometry&&f.highlightGeometry);const d=vm.runInContext(`path(${JSON.stringify(f.geometry)})`,ctx);assert(d&&d.includes('L')&&!d.includes('NaN'),id+' route')}
for(const name of Object.keys(continentCounts).filter(n=>n!=='Oceania')){const t=vm.runInContext(`continentViewTransform('${name}')`,ctx);assert(t.k>=1&&t.k<=5&&Number.isFinite(t.x)&&Number.isFinite(t.y))}
console.log('PASS: six full-continent packs (195 countries), consistent flashcard pools, preserved subregions, and real Suez/Panama canal centerlines.');

for(const c of data)for(const variant of ['name','code'])for(let pass=0;pass<4;pass++){
 const q=vm.runInContext(`makeCurrencyQuestion(byCode['${c.code}'],null,'${variant}')`,ctx);
 assert.equal(q.type,'currency');assert.equal(q.variant,variant);assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert(q.choices.includes(q.correct));
 const valid=variant==='code'?Object.keys(c.currencies):Object.values(c.currencies).map(v=>v.name);
 assert(valid.includes(q.correct));assert.equal(q.choices.filter(v=>valid.includes(v)).length,1,c.name+' ambiguous currency distractor');
 const review=vm.runInContext(`makeQuestion(byCode['${c.code}'],'currency','review-key','${variant}')`,ctx);assert.equal(review.key,'review-key');assert.equal(review.variant,variant);
}
vm.runInContext('buildRecallIndex()',ctx);
const nameEval=code=>vm.runInContext(code,ctx);
assert.equal(nameEval("namingTargets('region','Middle East','A').length"),17);
assert.equal(nameEval("namingTargets('region','Africa','A').length"),54);
assert.equal(nameEval("namingTargets('region','North America','A').length"),23);
assert.equal(nameEval("namingTargets('letter','Africa','A').length"),data.filter(c=>/^A/i.test(c.name)).length);
assert.equal(nameEval("namingTargets('combined','Africa','A').map(c=>c.name).sort().join('|')"),'Algeria|Angola');
assert.equal(nameEval("namingTargets('letter','World','X').length"),0);
assert(!nameEval("namingAvailableLetters('combined','Southern Africa').includes('X')"));
nameEval("namingState={kind:'region',scope:'Middle East',letter:'A',targets:namingTargets('region','Middle East','A'),found:[]}");
for(const name of ['Turkey','Türkiye','UAE','Saudi Arabia'])assert.equal(nameEval(`classifyNaming(${JSON.stringify(name)},namingState).kind`),'valid');
assert.equal(nameEval("classifyNaming('Brazil',namingState).kind"),'outside');
nameEval("namingState.found=['ARE']");assert.equal(nameEval("classifyNaming('United Arab Emirates',namingState).kind"),'duplicate');
nameEval("namingState={kind:'letter',scope:'World',letter:'N',targets:namingTargets('letter','World','N'),found:[]}");
assert.equal(nameEval("classifyNaming('Niger',namingState).code"),'NER');assert.equal(nameEval("classifyNaming('Nigeria',namingState).code"),'NGA');
assert.equal(nameEval("classifyNaming('Korea',namingState).kind"),'ambiguous');
for(const deck of ['flags','capitals','reverseCapitals','currencies','languages','regionalCapitals','terms']){
 const card=nameEval(`buildFlashCards('${deck}','World','USA')[0]`);
 const front=nameEval(`flashAudioText(${JSON.stringify(card)},false)`),back=nameEval(`flashAudioText(${JSON.stringify(card)},true)`);
 assert.equal(back,card.answer);if(deck==='flags')assert.equal(front,card.prompt);else assert(front.includes(card.title));
}
console.log('PASS: 1560 currency questions with single-valid distractors; currency review variants; region/letter/combined naming, aliases, duplicates, ambiguity and Niger/Nigeria; flashcard audio respects the visible face.');
// Exercise speech selection and lifecycle without depending on voices installed on the QA host.
const speechNodes={'#audioStatus':{textContent:''},'#audioStop':{disabled:true}};
const speechCalls=[];let speechVoiceList=[{voiceURI:'english-test',lang:'en-US',name:'Test English',default:true},{voiceURI:'french-test',lang:'fr-FR',name:'French'}];
const speechHarness=vm.createContext({console,localStorage:{getItem:()=>null},$:(s)=>speechNodes[s],$$:()=>[],esc:s=>String(s),toast:s=>speechCalls.push(['message',s]),setTimeout:()=>1,clearTimeout:()=>{},window:{speechSynthesis:{cancel:()=>speechCalls.push(['cancel']),getVoices:()=>speechVoiceList,speak:u=>{speechCalls.push(['speak',u]);u.onstart()},speaking:false}},SpeechSynthesisUtterance:function(text){this.text=text}});
vm.runInContext(fs.readFileSync(base+'pronunciation.js','utf8'),speechHarness);
assert.equal(vm.runInContext("audioVoices().length",speechHarness),1);
assert(vm.runInContext("speakAtlasText('USD')",speechHarness));
let said=speechCalls.filter(c=>c[0]==='speak').at(-1)[1];assert.equal(said.text,'U S D');assert.equal(said.lang,'en-US');assert.equal(said.rate,.85);assert.equal(speechNodes['#audioStop'].disabled,false);
vm.runInContext('stopAtlasAudio()',speechHarness);assert.equal(speechNodes['#audioStop'].disabled,true);
speechVoiceList=[];assert.equal(vm.runInContext("speakAtlasText('Manama')",speechHarness),false);assert(speechNodes['#audioStatus'].textContent.includes('No English voice'));
console.log('PASS: English voice filtering, currency code spelling, configured rate, cancellation, stop-state cleanup and unavailable-voice feedback.');
vm.runInContext("page='learn';recallState=null;currentQuestion=null;audioPrefs.autoplay=false;const guideCountry={name:'Bahrain',capital:['Manama'],languages:['Arabic'],currencies:{BHD:{name:'Bahraini dinar'}}}",ctx);
assert(nameEval('countryAudioSummary(guideCountry)').includes('Manama'));
let autoplayHits=0;ctx.speakProbe=()=>{autoplayHits++};nameEval('speakAtlasText=speakProbe');nameEval('autoplayCountry(guideCountry)');assert.equal(autoplayHits,0);
nameEval('audioPrefs.autoplay=true;autoplayCountry(guideCountry)');assert.equal(autoplayHits,1);
for(const view of ['play','flashcards','recall','naming']){nameEval(`page='${view}';autoplayCountry(guideCountry)`);assert.equal(autoplayHits,1)}
nameEval("page='learn';recallState={};autoplayCountry(guideCountry)");assert.equal(autoplayHits,1);
console.log('PASS: exploration-only autoplay guard; country reading includes capital, language and currency facts.');

const studyValidation=vm.runInContext(`(()=>{
 const roster=quizItems(countries,'mixed');
 const world=quizItems(countries,'flag');
 const asia=quizItems(countries.filter(c=>countryInScope(c,'Asia')),'capital');
 const allAdmin=adminStudyItems(adminPacks.find(p=>p.code==='USA').units,'map',false);
 const q=makeQuestion(byCode.BHR,'map');
 const neighbor=makeQuestion(byCode.CAN,'border');
 const size=makeQuestion(byCode.USA,'population');
 const compare=makeQuestion(byCode.USA,'compare',null,null,true);
 const repeated=makeQuestion(byCode.USA,'compare',null,null,true);
 const day=1000000000, key='map:BHR',question={...q,studyKey:key};
 const round={spaced:true,questions:[question],index:0,retried:new Set()};
 progress.study={};
 recordStudyResult(round,question,false,day);
 const missed=[round.questions.length,progress.study[key].stage,progress.study[key].due];
 recordStudyResult(round,question,true,day);
 const correct=[round.questions.length,progress.study[key].stage,progress.study[key].due];
 const availability=[sortedStudyItems([question],day).length,sortedStudyItems([question],day+600000).length];
 delete progress.study;
 return {
  mixed: new Set(roster.map(r=>r.country.code)).size,
  all:world.length, asiaExcludesComplex:asia.every(r=>!CAPITAL_EXCLUDE.has(r.country.code)), admin:allAdmin.length,
  typed:[typedQuizAnswer(q,'Bahrain'),!typedQuizAnswer(q,'Qatar'),typedQuizAnswer(neighbor,'USA'),typedQuizAnswer(size,size.correct)],
  stable:compare.correct===repeated.correct&&compare.explanation===repeated.explanation,
  missed,correct,availability
 };
})()`,ctx);
assert.deepEqual(JSON.parse(JSON.stringify(studyValidation)),{
 mixed:195,all:195,asiaExcludesComplex:true,admin:51,typed:[true,true,true,true],
 stable:true,missed:[2,0,1000000000],correct:[2,1,1000600000],availability:[0,1]
});
console.log('PASS: unique All-round country coverage, regional division coverage, typed answers, stable comparisons and spaced retries.');
