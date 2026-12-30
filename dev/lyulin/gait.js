// One complete left/right stride, in metres. Advance the same cycle from
// actual ground travel for soles, hips and audio, including short stair steps.
export function stride(run,stairs){
 const flat=1.46+1.67*run
 return flat+(1.2+.92*run-flat)*stairs
}
