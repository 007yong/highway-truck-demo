import pandas as pd, numpy as np, json
P=pd.read_pickle('panel.pkl'); P=P[P.tot>=10].copy()
P['strat']=P.avc+'_'+P.hour.astype(str)+'_'+P.wkend.astype(str)
P['V']=P.tot/1e6  # 백만 대
q=P.share.quantile([.2,.4,.6,.8]).values; P['sq']=np.searchsorted(q,P.share.values,side='right')
hi=P.share.quantile(.6); P['hish']=P.share>=hi
P['good']=(~P.wet.fillna(False).astype(bool))&(~P.lowvis.fillna(False).astype(bool))
def crude(m1,m0,y='y'):
    a,b=P.loc[m1,y].sum(),P.loc[m0,y].sum(); T1,T0=P.loc[m1,'V'].sum(),P.loc[m0,'V'].sum()
    r=(a/T1)/(b/T0); se=np.sqrt(1/a+1/b); return r, r*np.exp(-1.96*se), r*np.exp(1.96*se), int(a), a/T1
def mh(m1,m0,y='y',strat='strat'):
    d=P[m1|m0]; e=m1[m1|m0]
    g=pd.DataFrame({'s':d[strat].values,'a':np.where(e,d[y],0),'b':np.where(~e,d[y],0),'T1':np.where(e,d.V,0),'T0':np.where(~e,d.V,0)}).groupby('s').sum()
    g=g[(g.T1>0)&(g.T0>0)]; T=g.T1+g.T0
    R=(g.a*g.T0/T).sum(); S=(g.b*g.T1/T).sum(); irr=R/S
    var=(g.T1*g.T0*(g.a+g.b)/T**2).sum()/(R*S); se=np.sqrt(var)
    return irr, irr*np.exp(-1.96*se), irr*np.exp(1.96*se), int(g.a.sum())
res={}
wet=P.wet.fillna(False).astype(bool); snow=P.snow.fillna(False).astype(bool); lv=P.lowvis.fillna(False).astype(bool); cold=P.cold.fillna(False).astype(bool)
res['비']=(crude(wet&~snow,P.good), mh(wet&~snow,P.good))
res['눈']=(crude(snow,P.good), mh(snow,P.good))
res['시정1km미만']=(crude(lv,P.good), mh(lv,P.good))
res['노면결빙(지면0도이하)·건조']=(crude(cold&~wet,P.good&~cold), mh(cold&~wet,P.good&~cold))
for k in range(1,5): res[f'화물차비율 {k+1}분위']=(crude(P.sq==k,P.sq==0), mh(P.sq==k,P.sq==0))
base=P.good&~P.hish
res['맑음·화물차많음']=(crude(P.good&P.hish,base), mh(P.good&P.hish,base))
res['비눈·화물차적음']=(crude(wet&~P.hish,base), mh(wet&~P.hish,base))
res['비눈·화물차많음']=(crude(wet&P.hish,base), mh(wet&P.hish,base))
# 졸음 vs 나머지
P['yoth']=P.y-P.ysl
res['졸음사고: 화물차많음']=(crude(P.hish,~P.hish,'ysl'), mh(P.hish,~P.hish,'ysl'))
res['졸음 외 사고: 화물차많음']=(crude(P.hish,~P.hish,'yoth'), mh(P.hish,~P.hish,'yoth'))
res['사망사고: 화물차많음']=(crude(P.hish,~P.hish,'yd'), mh(P.hish,~P.hish,'yd'))
res['전체사고: 화물차많음']=(crude(P.hish,~P.hish), mh(P.hish,~P.hish))
# 비 오는 날 화물차 많을때 vs 적을때 (within wet)
res['비 올 때 화물차 많음 vs 적음']=(crude(wet&P.hish,wet&~P.hish), mh(wet&P.hish,wet&~P.hish))
res['맑을 때 화물차 많음 vs 적음']=(crude(P.good&P.hish,P.good&~P.hish), mh(P.good&P.hish,P.good&~P.hish))
print('quintile cuts', np.round(q,3), 'hi', round(hi,3))
for k,(c,m) in res.items():
    print(f"{k:28s} crude {c[0]:.2f} ({c[1]:.2f}-{c[2]:.2f}) n={c[3]:4d} | MH {m[0]:.2f} ({m[1]:.2f}-{m[2]:.2f}) n={m[3]}")
json.dump({k:{'crude':[round(x,3) for x in c[:3]],'n':c[3],'mh':[round(x,3) for x in m[:3]],'n_mh':m[3]} for k,(c,m) in res.items()},open('mh.json','w'),ensure_ascii=False,indent=1)
