// Calendar boundaries are local midnights. Do not count 24-hour intervals across DST.
const albumPeriods=[
 {name:'一周的故事',when:'周日 18 点整理，周一零点补齐',
  rule:'周一零点起随收随看。周日 18 点整理，之后收到的照片在下周一零点补齐。',
  pick:'同一天可选多位家人。把同组照片、留言和您的回复放在一起，再按收图时间讲这一周。',
  example:'6 月 8 日至 14 日，妈妈收到八组分享。绣球花和风筝入选故事，其他分享仍可从右上角查看。'},
 {name:'月度记忆',when:'每月 1 日自动整理上月',
  rule:'每月 1 日零点起自动整理上个自然月的有效分享。',
  pick:'先看不同家人给您捎来了什么。有原话或配文确认，才把约定和后续串起来。其他分享各讲各的。',
  example:'6 月 14 日 15:20，小刚发来去年的银杏照，建国说孩子还记得您教的包饺子手法，小敏发来风筝照。您只在小敏这组说「下回带上我」。20 日小敏发来合照，写着「这次妈妈也来啦」。7 月 1 日，四组照片一起入选六月的故事。'},
 {name:'季度记忆',when:'每季首日自动整理上季',
  rule:'每年 1、4、7、10 月 1 日零点起自动整理上个自然季度的有效分享。',
  pick:'找不同月份、不同家人提到的同一件事或同一个主题。围绕您教过、说过或参与过的事来讲。没有依据就分开讲。',
  example:'4 月建国分享您教孩子包饺子的照片，6 月小明提起您教的馅儿，小敏说起您教的风筝。第二季度以「您教会的两件事」串起三位家人的分享。'},
 {name:'年度记忆',when:'元旦自动整理上一年',
  rule:'每年 1 月 1 日零点起自动整理上一自然年。没有有效分享就不生成年度记忆。',
  pick:'春为 3–5 月，夏为 6–8 月，秋为 9–11 月，冬为当年 1、2、12 月。每季选一张，兼顾不同家人的视角。空季标「暂无记录」，播放时跳过。',
  example:'2027 年元旦回顾上一年。春天建国发来您教孩子包饺子的照片，夏天和秋天收到小敏的风筝照和银杏照。冬天小刚发来饭桌照，您说「他能自己包了」。'}
]
function albumRange(i,time){
 const d=new Date(time),y=d.getFullYear(),m=d.getMonth()
 if(i===0){
  const day=d.getDate()-(d.getDay()+6)%7
  const first=new Date(y,m,day),last=new Date(y,m,day+6)
  const short=date=>(date.getMonth()+1)+'月'+date.getDate()+'日'
  const compact=date=>(date.getMonth()+1)+'/'+date.getDate()
  return {start:+first,end:+new Date(y,m,day+7),ready:+new Date(y,m,day+6,18),
   cardLabel:first.getMonth()===last.getMonth()?short(first)+'至'+last.getDate()+'日':compact(first)+'–'+compact(last),
   label:first.getFullYear()+'年'+short(first)+'至'+(first.getFullYear()===last.getFullYear()?'':last.getFullYear()+'年')+short(last)}
 }
 const span=[0,1,3,12][i],month=m-m%span
 return {start:+new Date(y,month,1),end:+new Date(y,month+span,1),
  label:y+'年'+(i===1?(m+1)+'月':i===2?'第'+(month/3+1)+'季度':'')}
}
