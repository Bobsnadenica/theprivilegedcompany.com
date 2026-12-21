import {Sound} from '../sound.js?v=4';

// Mix wind, nearby engines and footfalls on the same limited bus as the tools.
// No audio or network activity is needed before the player enters the city.
export class StreetSound extends Sound {
    enable(on){
        if(!on&&this.layers){
            for(const l of this.layers)l.source.stop(this.ctx.currentTime+.06);
            this.layers=null;
        }
        if(!super.enable(on)||this.layers)return;
        const ctx=this.ctx;
        const layer=(type,hz)=>{
            const gain=ctx.createGain(),filter=ctx.createBiquadFilter();
            const source=type==='noise'?ctx.createBufferSource():ctx.createOscillator();
            if(type==='noise'){source.buffer=this.noise;source.loop=true;}
            else{source.type=type;source.frequency.value=hz;}
            filter.type='lowpass';filter.frequency.value=hz;
            gain.gain.value=0;
            source.connect(filter).connect(gain).connect(this.bus);
            source.start();
            return {source,filter,gain:gain.gain};
        };
        this.layers=[layer('noise',510),layer('triangle',110),layer('noise',290)];
        this.next=0;this.nextStep=0;
    }
    update(actors,eye,gait,boost,slow){
        if(!this.layers)return;
        const now=this.ctx.currentTime;
        if(now<this.next)return;
        this.next=now+.04;
        const [wind,engine,feet]=this.layers;
        let level=0,rpm=0;
        for(const a of actors){
            if(!a.active||a.type!=='car')continue;
            const volume=(1+a.speed*.06)/(1+eye.distanceToSquared(a.mesh.position)*.02);
            if(volume>level){level=volume;rpm=67+a.speed*6;}
        }
        engine.source.frequency.setTargetAtTime(rpm*(slow?.65:1),now,.18);
        engine.gain.setTargetAtTime(level*.048,now,.13);
        wind.gain.setTargetAtTime(boost?.34:.062+level*.08+Math.max(0,eye.y)*.002,now,.12);
        wind.filter.frequency.setTargetAtTime(boost?940:510,now,.15);
        if(gait>.15&&now>=this.nextStep){
            this.nextStep=now+(slow?.8:.33)/Math.sqrt(gait);
            feet.gain.setTargetAtTime(.68,now,.005);
            feet.gain.setTargetAtTime(0,now+.017,.032);
        }
    }
}
