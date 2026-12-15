const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 try{
  for(const touch of [false,true]){
   const page=await browser.newPage({hasTouch:touch,viewport:touch?{width:390,height:844}:{width:1440,height:1100}})
   page.setDefaultTimeout(5000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto('http://127.0.0.1:3000/Lerncourt.html')
   const cards=page.locator('#board .col').first().locator('.card')
   const ids=()=>cards.evaluateAll(els=>els.map(el=>el.dataset.id))
   const dates=()=>page.evaluate(()=>data.tasks.map(t=>[t.id,t.d,t.done]).sort())
   const original=await dates()
   for(const view of [0,1]){
    const open=()=>page.evaluate(v=>{go(v);week=data.start;render()},view)
    await open()
    const initial=await ids()
    assert(initial.length>=3)
    const n=touch?1:2
    const expected=initial.slice()
    expected.splice(n,0,expected.shift())
    if(touch)await cards.first().getByLabel('Nach unten').tap()
    else{
     const box=await cards.nth(n).boundingBox()
     await cards.first().dragTo(cards.nth(n),{targetPosition:{x:35,y:box.height-12}})
    }
    assert.deepEqual(await ids(),expected)
    await page.getByText('Rückgängig',{exact:true}).click()
    assert.deepEqual(await ids(),initial)
    if(touch)await cards.nth(1).getByLabel('Nach oben').tap()
    else await cards.nth(n).dragTo(cards.first(),{targetPosition:{x:35,y:10}})
    const up=initial.slice()
    up.unshift(up.splice(n,1)[0])
    assert.deepEqual(await ids(),up)
    await page.reload()
    await open()
    assert.deepEqual(await ids(),up)
    assert.deepEqual(await dates(),original)
    assert.deepEqual(errors,[])
   }
   console.log(touch?'Touch OK':'Desktop OK')
   await page.close()
  }
 }finally{await browser.close()}
})()
