// Treat keyboard and individual fingers as separate inputs. With both
// pedals held the most recently pressed one wins. Use simulation time so
// a quick press between two rendered frames still moves a stationary car.
export class Pedals {
 held=new Map()
 clear(){
  this.stopFor=null
  this.held.clear()
  this.pulse=null
 }
 stop(ride){
  this.clear()
  this.stopFor=ride
 }
 stopping(ride){
  if(ride!==this.stopFor||!ride||Math.abs(ride.speed)<.01)this.stopFor=null
  return !!this.stopFor
 }
 press(source,code,game){
  const dir=code==='KeyS'||code==='ArrowDown'?-1:code==='KeyW'||code==='ArrowUp'?1:0
  if(!dir)return
  this.stopFor=null
  this.held.set(source,dir)
  this.pulse=dir<0&&Math.abs(game.ride?.speed)<.85?
   {source,ride:game.ride,until:game.time+.2}:null
 }
 release(source,cancel=false){
  this.held.delete(source)
  if(cancel&&this.pulse?.source===source)this.pulse=null
 }
 read(game,brake){
  if(brake||this.pulse?.ride!==game.ride||game.time>=this.pulse?.until)this.pulse=null
  let input=0
  for(const value of this.held.values())input=value
  return input||(this.pulse?-1:0)
 }
}
