'use strict';
let audioPrefs={autoplay:false,rate:.85,voice:''},audioSequence=0,audioUtterance=null,audioTimer=null;
try{audioPrefs={...audioPrefs,...JSON.parse(localStorage.getItem('atlas-audio')||'{}')};audioPrefs.rate=[.65,.85,1].includes(+audioPrefs.rate)?+audioPrefs.rate:.85;audioPrefs.autoplay=audioPrefs.autoplay===true}catch(e){}
const AUDIO_ICON='<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M11 4 5 9H2v6h3l6 5V4Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function audioSupported(){return typeof window!=='undefined'&&'speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined'}
function audioVoices(){return audioSupported()?window.speechSynthesis.getVoices().filter(v=>/^en(?:[-_]|$)/i.test(v.lang)):[]}
function audioButton(text,label=text){return `<button type="button" class="speak-button" data-speak="${esc(text)}" aria-label="Pronounce ${esc(label)}" title="Hear English pronunciation" ${audioSupported()?'':'disabled'}>${AUDIO_ICON}</button>`}
function spokenList(values){return values.map(text=>`<span class="spoken-term"><span>${esc(text)}</span>${audioButton(text)}</span>`).join('<span class="term-divider" aria-hidden="true"> · </span>')}
function audioStatus(text){const el=$('#audioStatus');if(el)el.textContent=text}
function audioProblem(text){audioStatus(text);toast(text)}
function stopAtlasAudio(){audioSequence++;clearTimeout(audioTimer);audioTimer=null;if(audioSupported())window.speechSynthesis.cancel();audioUtterance=null;$$('.speak-button.is-speaking').forEach(b=>b.classList.remove('is-speaking'));if($('#audioStop'))$('#audioStop').disabled=true}
function speakAtlasText(text,button=null){
 stopAtlasAudio();if(!text?.trim())return false;if(!audioSupported()){audioProblem('Speech is unavailable in this browser.');return false}
 const voices=audioVoices();if(!voices.length){audioProblem('No English voice is available yet. Enable an English system voice or try another browser, then retry.');return false}
 const voice=voices.find(v=>v.voiceURI===audioPrefs.voice)||voices.find(v=>v.default)||voices[0],token=audioSequence;
 const utterance=new SpeechSynthesisUtterance((/^[A-Z]{3}$/.test(text)?text.split('').join(' '):text).replace(/\s*\([^)]*\)/g,'').replace(/ · | \/ /g,', '));audioUtterance=utterance;utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=audioPrefs.rate;
 const finish=()=>{if(token!==audioSequence)return;clearTimeout(audioTimer);button?.classList.remove('is-speaking');if($('#audioStop'))$('#audioStop').disabled=true;audioUtterance=null};
 utterance.onstart=()=>{if(token!==audioSequence)return;clearTimeout(audioTimer);button?.classList.add('is-speaking');audioStatus('Speaking: '+text);if($('#audioStop'))$('#audioStop').disabled=false};
 utterance.onend=()=>{finish();if(token===audioSequence)audioStatus('Ready. Click any speaker to hear it again.')};
 utterance.onerror=e=>{finish();if(token===audioSequence&&e.error!=='canceled'&&e.error!=='interrupted')audioProblem('Audio could not play. Click the speaker to retry; your browser may require a click to enable sound.')};
 try{window.speechSynthesis.speak(utterance);if($('#audioStop'))$('#audioStop').disabled=false;audioStatus('Preparing: '+text);audioTimer=setTimeout(()=>{if(token===audioSequence&&!window.speechSynthesis.speaking){stopAtlasAudio();audioProblem('Audio did not start. Click the speaker to retry, or choose another English voice.')}},5000);return true}catch(e){finish();audioProblem('Audio could not play in this browser. Try another available voice.');return false}
}
function saveAudioPrefs(){try{localStorage.setItem('atlas-audio',JSON.stringify(audioPrefs))}catch(e){}}
function countryAudioSummary(c){return `${c.name}. ${c.capital.length?'Listed capital: '+c.capital.join(', ')+'. ':''}Languages: ${c.languages.join(', ')}. Currencies: ${Object.values(c.currencies).map(v=>v.name).join(', ')}.`}
function autoplayCountry(c){if(page==='learn'&&!recallState&&!currentQuestion&&audioPrefs.autoplay)speakAtlasText(countryAudioSummary(c))}
function autoplayPlace(text){if(page==='learn'&&!recallState&&!currentQuestion&&audioPrefs.autoplay)speakAtlasText(text)}
function renderAudioVoices(){const select=$('#audioVoice');if(!select)return;const voices=audioVoices();select.innerHTML=voices.length?voices.map(v=>`<option value="${esc(v.voiceURI)}">${esc(v.name)} · ${esc(v.lang)}</option>`).join(''):'<option value="">No English voice available</option>';select.disabled=!voices.length;const choice=voices.find(v=>v.voiceURI===audioPrefs.voice)||voices.find(v=>v.default)||voices[0];if(choice)select.value=choice.voiceURI;audioStatus(!audioSupported()?'Speech is unavailable in this browser.':voices.length?'English guide voice ready.':'Waiting for an English system voice. Audio availability depends on your device.')}
function initializePronunciation(){
 $('#audioAutoplay').checked=audioPrefs.autoplay;$('#audioAutoplay').disabled=!audioSupported();$('#audioRate').value=audioPrefs.rate;
 $('#audioAutoplay').onchange=()=>{audioPrefs.autoplay=$('#audioAutoplay').checked;saveAudioPrefs();stopAtlasAudio();if(audioPrefs.autoplay){audioStatus('Autoplay is on for exploration only.');if(page==='learn'&&selected)autoplayCountry(byCode[selected]);else if(page==='learn'&&selectedFeature)autoplayPlace(geoFeatures.find(f=>f.id===selectedFeature)?.name||'')}};
 $('#audioVoice').onchange=()=>{stopAtlasAudio();audioPrefs.voice=$('#audioVoice').value;saveAudioPrefs();audioStatus('Voice updated. Click a speaker to listen.')};$('#audioRate').onchange=()=>{stopAtlasAudio();audioPrefs.rate=+$('#audioRate').value;saveAudioPrefs();audioStatus('Reading speed updated.')};$('#audioStop').onclick=()=>{stopAtlasAudio();audioStatus('Stopped.')};$('#audioTest').onclick=()=>speakAtlasText('Welcome to Atlas Club. Let’s explore the world.');
 document.addEventListener('click',e=>{const button=e.target.closest('[data-speak]');if(!button)return;e.preventDefault();e.stopPropagation();if(button.classList.contains('is-speaking')){stopAtlasAudio();audioStatus('Stopped.')}else speakAtlasText(button.dataset.speak,button)});
 if(audioSupported())window.speechSynthesis.addEventListener('voiceschanged',renderAudioVoices);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAtlasAudio()});window.addEventListener('pagehide',stopAtlasAudio);renderAudioVoices();
}
function flashAudioText(card,back){return back?card.answer:card.deck==='flags'?card.prompt:card.title+'. '+card.prompt}
