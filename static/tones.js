// Start time, frequency in Hz and decay in seconds.
/** @type {Record<string,number[][]>} */
export const patterns={
  'Classic chime':[[0,660,.36],[.12,880,.36]],
  'Triple pulse':[[0,880,.14],[.17,880,.14],[.34,1175,.32]],
  'Arcade rise':[[0,523,.13],[.09,659,.13],[.18,784,.13],[.27,1047,.18],[.46,1568,.39]],
  'Double ring':[[0,988,.22],[.12,1319,.26],[.48,988,.22],[.6,1319,.32]],
  'Bright bells':[[0,784,.65],[.22,1175,.68],[.44,1568,.76]],
  'Radar':[[0,1397,.16],[.14,698,.18],[.38,1397,.16],[.52,698,.18],[.77,1397,.28]]
}
let stop=()=>{}
/** @param {string} name @param {number} volume */
export async function playTone(name,volume){
  stop()
  if(!(volume>0))return false
  const ctx=new AudioContext()
  const notes=Object.hasOwn(patterns,name)?patterns[name]:patterns['Classic chime']
  const classic=notes===patterns['Classic chime']
  const level=Math.min(100,volume)/600
  let end=0
  for(const [delay,hz,length] of notes){
    const at=ctx.currentTime+delay
    end=Math.max(end,delay+length)
    for(const harmonic of classic?[1]:[1,2]){
      const tone=ctx.createOscillator(),gain=ctx.createGain()
      const peak=level*(harmonic===1?1:.23)
      tone.frequency.value=hz*harmonic
      if(name==='Arcade rise')tone.type='triangle'
      gain.gain.setValueAtTime(0,at)
      gain.gain.linearRampToValueAtTime(peak,at+(classic ? .012 : .006))
      if(!classic)gain.gain.setValueAtTime(peak,at+Math.min(.09,length*.45))
      gain.gain.exponentialRampToValueAtTime(.00001,at+length)
      tone.connect(gain).connect(ctx.destination)
      tone.start(at)
      tone.stop(at+length+.01)
    }
  }
  const timer=setTimeout(()=>ctx.close(),end*1000+200)
  stop=()=>{clearTimeout(timer);if(ctx.state!=='closed')void ctx.close()}
  if(ctx.state==='suspended')await ctx.resume()
  return ctx.state==='running'
}
