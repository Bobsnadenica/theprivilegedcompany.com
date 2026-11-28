// Four voicings share a D pedal. Reveal each chapter with a soft two-note glass motif.
const notes = [146.83, 220, 293.66, 329.63, 369.99];
const voicings = [
    [.18,.11,.04,0,0], [.15,.07,0,.09,0],
    [.13,.06,0,0,.09], [.14,.08,.07,.04,0]
];
const motifs = [[440,587.33],[493.88,659.25],[554.37,739.99],[659.25,587.33]];

export function createTourScore(context) {
    const master=context.createGain();
    master.gain.value=0;
    master.connect(context.destination);
    const voices=notes.map(hz=>{
        const voice=context.createOscillator(), level=context.createGain();
        voice.frequency.value=hz;
        level.gain.value=0;
        voice.connect(level).connect(master);
        voice.start();
        return level.gain;
    });
    let chapter=-1, lastStrike=-Infinity;
    function strike(hz,start) {
        const tone=context.createOscillator(), envelope=context.createGain();
        tone.type='triangle';
        tone.frequency.value=hz;
        envelope.gain.setValueAtTime(0,start);
        envelope.gain.linearRampToValueAtTime(.14,start+.035);
        envelope.gain.exponentialRampToValueAtTime(.0001,start+1.8);
        tone.connect(envelope).connect(master);
        tone.onended=()=>{tone.disconnect();envelope.disconnect();};
        tone.start(start);tone.stop(start+1.85);
    }
    return {
        setChapter(next) {
            if(chapter===next)return;
            chapter=next;
            const now=context.currentTime;
            voices.forEach((gain,i)=>gain.setTargetAtTime(voicings[next][i],now,.42));
            if(now-lastStrike<1.4)return;
            lastStrike=now;
            motifs[next].forEach((hz,i)=>strike(hz,now+.12+i*.44));
        },
        setDeparture(blend) {
            master.gain.setTargetAtTime(.15*(1-blend),context.currentTime,.16);
        },
        close() {
            master.gain.setTargetAtTime(0,context.currentTime,.025);
            setTimeout(()=>context.close().catch(()=>{}),150);
        }
    };
}
