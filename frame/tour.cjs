// Shared by the walkthrough, the presenter and the build. A repeated board can
// use [board, clip] to keep its narration attached when steps move.
const routes=[
 ['首次分享与回复','首次分享与回复',[
  'A01','AB2','AB3','A02','A03','A04','A05','A06','A07',['T02','2-T35'],['T02A','T02'],'T04','T05','T37','T06','T07','T08',
  'AN','AM','A08','A09','AS','TH','TF','T09'
 ]],
 ['待机相框','收图与轮播',[
  'T01',['T02','1-T02'],'T20','T35',['TH','1-5'],'T03',['TH','1-7'],['TF','1-TF'],'T44',['T09','1-T09'],'T12'
 ]],
 ['时光相册','按时间回顾',['T28','T13','T26','T27','T29','A15','T30','T31'],3],
 ['语音与触控','语音找图与回复',[
  ['T09','3-T09'],'T25',['T04','3-T04'],['T05','3-T05'],['T06','3-T06'],['T07','3-T07'],['T08','3-T08']
 ],2],
 ['上传失败与撤回','上传失败与撤回',[['A06','4-A06'],'A10',['A07','4-A07'],'AR','A11',['T01','4-T01']],7],
 ['主动关怀','主动关怀',['T45','T46','T47','T48','A16']]
]
const tracks=routes.map(([name,scene,steps,offset=0])=>({
 name,offset,
 ids:steps.map(step=>Array.isArray(step)?step[0]:step),
 clips:steps.map(step=>Array.isArray(step)?step[1]:step)
}))
const sceneNames=routes.map(route=>route[1])
const groups=[
 {name:'照片分享与互动',lanes:[0,5,3,4],summary:'看照片、听留言、回语音，也能体验小林听到家人当面约定后的问候'},
 {name:'待机相框',lanes:[1],summary:'从内置风景到家人照片，收图后自动切换'},
 {name:'时光相册',lanes:[2],summary:'按周、月、季、年回顾家人的分享'}
]
// Optional detours belong to the specified clip, never to every use of a board.
const branches={T02:['T42'],A08:['A08D','A08G'],TH:['TP'],T35:['T19'],'1-T09':['T21']}
const variants={
 likedFeed:'2-T09',threadPair:'TE',threadThree:'T10',threadPlayback:'T11',
 fixed:'T35-fixed',single:'T35-single',manual:'T35-manual',emptyFeed:'T09-empty',firstFeed:'T09-first',
 emptyAlbum:'T28-empty',firstAlbum:'T28-first',careOff:'care-off'
}
module.exports={tracks,sceneNames,groups,branches,variants}
