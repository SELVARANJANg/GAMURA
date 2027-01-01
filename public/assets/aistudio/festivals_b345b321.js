'use strict';
/* Date-specific festivals. Add a new year block here and redeploy; installed apps pick it up.
   Flags: t=Tamil, i=India, w=World. A trailing * means the date depends on moon sighting or local panchangam. */
const FESTIVALS={
2027:`01-14 t Bhogi
01-14 i Makar Sankranti
01-15 t Thai Pongal
01-16 t Mattu Pongal
01-16 t Thiruvalluvar Day
01-17 t Kaanum Pongal
01-17 t Uzhavar Thirunal
01-22 t Thai Poosam
02-06 w Chinese New Year
02-08 w Ramadan begins *
02-11 i Vasant Panchami
03-06 i Maha Shivaratri
03-10 w Eid al-Fitr (Ramzan) *
03-22 t Panguni Uthiram
03-23 i Holi
03-26 w Good Friday
04-07 i Ugadi / Gudi Padwa
04-14 t Puthandu (Tamil New Year)
04-14 i Vishu / Vaisakhi
04-15 i Ram Navami
04-19 i Mahavir Jayanti
05-17 w Eid al-Adha (Bakrid) *
05-20 i Buddha Purnima
06-09 w Dragon Boat Festival
06-16 w Muharram *
07-05 i Rath Yatra
08-03 t Aadi Perukku
08-15 w Milad-un-Nabi *
08-17 i Raksha Bandhan
08-25 i Krishna Jayanthi
09-04 t Vinayagar Chaturthi
09-12 i Onam
09-15 w Mid-Autumn Festival
10-08 t Ayudha Pooja / Saraswati Pooja
10-09 i Vijayadasami / Dussehra
10-18 i Karva Chauth
10-28 t Deepavali
10-29 i Diwali (North India)
10-30 i Govardhan Puja
10-31 i Bhai Dooj
11-04 i Chhath Puja
11-14 i Guru Nanak Jayanti
12-13 t Karthigai Deepam
12-25 w Hanukkah begins`
};
/* Same date every year: "MM-DD flag name" */
const FIXED=`01-01 w New Year's Day
01-12 i National Youth Day
01-24 w Day of Education
01-26 i Republic Day
01-30 i Martyrs' Day
02-04 w World Cancer Day
02-14 w Valentine's Day
02-21 w Mother Language Day
02-28 i National Science Day
03-08 w Women's Day
03-21 w Day of Forests
03-22 w World Water Day
03-23 w World Meteorological Day
04-01 w April Fools' Day
04-07 w World Health Day
04-14 i Ambedkar Jayanti
04-22 w Earth Day
04-23 w World Book Day
05-01 w Workers' Day
05-31 w No Tobacco Day
06-05 w Environment Day
06-08 w World Oceans Day
06-21 w Yoga Day
07-01 i Doctors' Day
07-11 w Population Day
07-15 t Kamarajar Birthday
08-12 w Youth Day
08-15 i Independence Day
08-19 w Photography Day
08-22 t Madras Day
08-29 i National Sports Day
09-05 i Teachers' Day
09-08 w Literacy Day
09-14 i Hindi Diwas
09-15 i Engineers' Day
09-21 w Day of Peace
09-27 w Tourism Day
10-02 i Gandhi Jayanti
10-05 w World Teachers' Day
10-10 w Mental Health Day
10-15 i APJ Abdul Kalam Birthday
10-24 w United Nations Day
10-31 w Halloween
11-01 i Several State Formation Days
11-14 i Children's Day
11-19 w Men's Day
11-20 w World Children's Day
11-26 i Constitution Day
12-01 w World AIDS Day
12-10 w Human Rights Day
12-24 w Christmas Eve
12-25 w Christmas
12-31 w New Year's Eve`;
const parseDays=(text,map,year)=>text.split('\n').forEach(line=>{
  const [md,group,...name]=line.split(' ');
  (map[md]||=[]).push({name:name.join(' '),group});
});
const dayCache={};
/* Special days for one year: fixed, date-specific and rule-based. */
function specialDays(y){
  if(dayCache[y])return dayCache[y];
  const map={};
  parseDays(FIXED,map);
  if(FESTIVALS[y])parseDays(FESTIVALS[y],map);
  const put=(date,name)=>(map[date.toISOString().slice(5,10)]||=[]).push({name,group:'w'});
  const nth=(m,weekday,n)=>new Date(Date.UTC(y,m-1,1+(weekday-new Date(Date.UTC(y,m-1,1)).getUTCDay()+7)%7+(n-1)*7));
  put(nth(5,0,2),"Mother's Day");
  put(nth(6,0,3),"Father's Day");
  put(nth(8,0,1),'Friendship Day');
  put(nth(11,4,4),'Thanksgiving (US)');
  /* Western Easter (Gregorian computus) */
  const a=y%19,b=Math.floor(y/100),c=y%100,h=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30;
  const l=(32+2*(b%4)+2*Math.floor(c/4)-h-c%4)%7,m=Math.floor((a+11*h+22*l)/451);
  put(new Date(Date.UTC(y,Math.floor((h+l-7*m+114)/31)-1,(h+l-7*m+114)%31+1)),'Easter Sunday');
  return dayCache[y]=map;
}
