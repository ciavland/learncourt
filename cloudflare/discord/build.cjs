// Reuse the offline app's exact grading, spaced repetition and time windows.
const fs=require('node:fs')
const html=fs.readFileSync(__dirname+'/../../Lerncourt.html','utf8')
function part(a,b){
 const i=html.indexOf(a),j=html.indexOf(b,i)
 if(i<0||j<=i)throw Error('Missing app section '+a)
 return html.slice(i,j)
}
fs.writeFileSync(__dirname+'/shared.generated.mjs',[
 'const '+part("date=d=>new Date(d+",',mon=d=>'),
 part('const practiceAreas=',',isPractice='),
 part('const busy=','function fixedEvents('),
 part('function fitDay(','function dayBudget('),
 part('const vocabDeck=','function validProof('),
 'export {busy,add,practiceAreas,bounds,eveningStart,fitDay,bedtime,vocabDeck,vocabGrade,vocabRound,vocabRecord,vocabComplete,recordLearning,progressInfo,progressLine,proofInfo,proofAnswer,proofFeedback}'
].join('\n'))
