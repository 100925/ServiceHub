module.exports={
 title:"Next appointment",
 section:"Schedule",
 roles:["customer","admin","provider"],
 note:"All active visits at the earliest upcoming time.",
 columns:["Booking","Service","Time","Status"],
 run({future,appointment}){
   return future.filter(j=>j.appointment===future[0].appointment).map(appointment)
 }
}
