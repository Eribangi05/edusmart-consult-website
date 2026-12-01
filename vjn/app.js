(function(){var d=document.documentElement,av=(d.dataset.langs||'en').split(',');function set(l){d.lang=l;try{localStorage.setItem('lg_'+location.pathname,l)}catch(e){}
document.querySelectorAll('.lang button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.l===l)})}
var s=null;try{s=localStorage.getItem('lg_'+location.pathname)}catch(e){}
if(!s||av.indexOf(s)<0){var n=(navigator.language||'en').slice(0,2);s=av.indexOf(n)>=0?n:av[0]}
document.querySelectorAll('.lang button').forEach(function(b){b.onclick=function(){set(b.dataset.l)}});set(s);
var els=document.querySelectorAll('.reveal');if('IntersectionObserver' in window){var io=new IntersectionObserver(function(e){e.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{threshold:.1});els.forEach(function(e){io.observe(e)});setTimeout(function(){els.forEach(function(e){e.classList.add('in')})},2500)}else{els.forEach(function(e){e.classList.add('in')})}})();