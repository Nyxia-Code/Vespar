import {playTone} from './tones.js'
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(sender.id!==chrome.runtime.id||message.action!=='chime')return
  playTone(message.tone,message.volume).then(reply,()=>reply(false))
  return true
})
