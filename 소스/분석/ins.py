import pandas as pd, numpy as np, json
P=pd.read_pickle('panel.pkl'); P=P[P.tot>=10].copy(); P['car']=P.tot-P.trk; P['V']=P.tot/1e6
P['strat']=P.avc+'_'+P.hour.astype(str)+'_'+P.wkend.astype(str)
wet=P.wet.fillna(False).astype(bool); good=(~wet)&(~P.lowvis.fillna(False).astype(bool))
# 1) hourly
H=P.groupby('hour').agg(y=('y','sum'),V=('V','sum'),trk=('trk','sum'),car=('car','sum'),tot=('tot','sum'))
H['rate']=H.y/H.V; H['share']=H.trk/H.tot; H['trk_frac']=H.trk/H.trk.sum(); H['car_frac']=H.car/H.car.sum()
night=list(range(0,6))
print('night rate / day rate', round(H.loc[night,'y'].sum()/H.loc[night,'V'].sum() / (H.loc[8:19,'y'].sum()/H.loc[8:19,'V'].sum()),2))
print('truck km share at 0-5h', round(H.loc[night,'trk_frac'].sum()*100,1),'%  car', round(H.loc[night,'car_frac'].sum()*100,1),'%')
# 2) exposure-weighted risk: stratum rate (site x hour x wkend) weighted by each class volume
def ratio(df):
    g=df.groupby('strat').agg(y=('y','sum'),V=('V','sum'),trk=('trk','sum'),car=('car','sum'))
    r=g.y/g.V
    return (r*g.trk).sum()/g.trk.sum() / ((r*g.car).sum()/g.car.sum())
def boot(df, B=200, seed=1):
    rng=np.random.default_rng(seed); sites=df.avc.unique(); grp={s:d for s,d in df.groupby('avc')}; out=[]
    for _ in range(B):
        ss=rng.choice(sites,len(sites)); d=pd.concat([grp[s].assign(strat=grp[s].strat+f'#{i}') for i,s in enumerate(ss)]); out.append(ratio(d))
    return np.percentile(out,[2.5,97.5])
cols=['avc','strat','y','V','trk','car']
base=P[cols]
r_all=ratio(base); ci_all=boot(base,150)
r_wet=ratio(P.loc[wet,cols]); ci_wet=boot(P.loc[wet,cols],150,2)
print('exposure-weighted risk truck/car all', round(r_all,2), np.round(ci_all,2), ' wet', round(r_wet,2), np.round(ci_wet,2))
# 3) rain IRR by night/day (MH)
def mh(m1,m0,strat='strat'):
    d=P[m1|m0]; e=m1[m1|m0]
    g=pd.DataFrame({'s':d[strat].values,'a':np.where(e,d.y,0),'b':np.where(~e,d.y,0),'T1':np.where(e,d.V,0),'T0':np.where(~e,d.V,0)}).groupby('s').sum()
    g=g[(g.T1>0)&(g.T0>0)]; T=g.T1+g.T0; R=(g.a*g.T0/T).sum(); S=(g.b*g.T1/T).sum(); irr=R/S
    se=np.sqrt((g.T1*g.T0*(g.a+g.b)/T**2).sum()/(R*S)); return round(irr,2), round(irr*np.exp(-1.96*se),2), round(irr*np.exp(1.96*se),2), int(g.a.sum())
nt=P.hour.isin(night)
print('rain IRR night', mh(wet&nt,good&nt), ' day', mh(wet&~nt,good&~nt))
# 4) site EB ranking
G=P.groupby('avc').agg(y=('y','sum'),V=('V','sum'),trk=('trk','sum'),tot=('tot','sum')); G['share']=G.trk/G.tot
Rbar=G.y.sum()/G.V.sum(); m=G.y/G.V; 
# method of moments for gamma k
var=np.average((m-Rbar)**2,weights=G.V)-Rbar/G.V.mean(); k=Rbar**2/max(var,1e-12)
G['eb']=(G.y+k)/(G.V+k/Rbar); G['rr']=G.eb/Rbar
S=pd.read_csv('sites.csv').set_index('avc'); G=G.join(S[['route','km']])
top=G[(G.share>=G.share.median())&(G.y>=5)].sort_values('eb',ascending=False).head(6)
print(top[['route','km','y','share','rr']].round(2))
# weekday-hour rate & truck volume
WH=P.groupby(['wd','hour']).agg(y=('y','sum'),V=('V','sum'),trk=('trk','sum')); WH['rate']=WH.y/WH.V
print('top wd-hour rates', WH.sort_values('rate',ascending=False).head(5).round(2))
json.dump(dict(hour=H[['rate','share','trk_frac','car_frac']].round(4).reset_index().values.tolist(),
  night_day=round(H.loc[night,'y'].sum()/H.loc[night,'V'].sum()/(H.loc[8:19,'y'].sum()/H.loc[8:19,'V'].sum()),2),
  trk_night=round(H.loc[night,'trk_frac'].sum(),3), car_night=round(H.loc[night,'car_frac'].sum(),3),
  ewr=[round(r_all,2),*np.round(ci_all,2).tolist()], ewr_wet=[round(r_wet,2),*np.round(ci_wet,2).tolist()],
  rain_night=mh(wet&nt,good&nt), rain_day=mh(wet&~nt,good&~nt),
  top=[[i,r.route,r.km,int(r.y),round(r.share,3),round(r.rr,2)] for i,r in top.iterrows()]),open('ins.json','w'),ensure_ascii=False)
