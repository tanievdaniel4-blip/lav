/* This file is shared between the local server and the standalone demo. */
const LAVEvents = (() => {
  const programs = {
    start:{title:'С нуля', minutes:90, price:1200, capacity:12},
    game:{title:'Игровая практика', minutes:120, price:1500, capacity:14}
  }
  const gyms = {
    north:{title:'Север',address:'ул. Спортивная, 12',metro:'Динамо'},
    east:{title:'Восток',address:'Измайловский проспект, 8',metro:'Измайловская'}
  }
  function schedule(now=Date.now()) {
    // All slots are in Moscow time. The event identity stays fixed at midnight.
    const msDay=86400000
    const today=Math.floor((now+3*3600000)/msDay)
    const days=[],events=[],upcomingToday=[]
    for(let i=0;i<=7;i++){
      const n=today+i
      const value=new Date(n*msDay)
      const day=value.toISOString().slice(0,10)
      if(i)days.push(day)
      const weekend=[0,6].includes(value.getUTCDay())
      const slots=weekend?['10:00','12:00','15:30','18:00']:['09:30','17:00','19:00','20:30']
      const filled=[
        [8,11,7,13],[9,14,5,9],[7,10,11,12],[5,13,9,10],
        [8,9,12,8],[6,11,8,14],[11,8,6,9]
      ][n%7]
      slots.forEach((time,k)=>{
        const program=k%2?'game':'start'
        const gym=(k===0||k===3)===(n%2===0)?'north':'east'
        const info=programs[program]
        const event={id:day+'-'+k,day,time,program,gym,...info,filled:filled[k]}
        if(i)events.push(event)
        else if(Date.parse(day+'T'+time+':00+03:00')>now)upcomingToday.push(event)
      })
    }
    return {days,events,upcomingToday}
  }
  return {programs,gyms,schedule}
})()
if(typeof module!=='undefined') module.exports=LAVEvents
