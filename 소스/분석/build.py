import pandas as pd, numpy as np, json
U='/mnt/user-data/uploads/예방의학교실_교통량/'
P=pd.read_csv(U+'분석/패널_통행.csv.gz', dtype={'date':str})
sites=json.load(open('/home/claude/truck/site/data/traffic.json'))['sites']
S=pd.DataFrame([s[:5] for s in sites],columns=['avc','route','km','lon','lat'])
W=pd.read_csv(U+'기상청_ASOS/ASOS_시간_2023_2025.csv.gz', usecols=['TM','STN','RN','TA','VS','TS'])
st=pd.read_csv(U+'기상청_ASOS/ASOS_지점_위치.csv'); st.columns=[c.strip('\ufeff') for c in st.columns]
st=st[st.STN.isin(W.STN.unique())]
def hv(lo1,la1,lo2,la2):
    lo1,la1,lo2,la2=map(np.radians,(lo1,la1,lo2,la2)); a=np.sin((la2-la1)/2)**2+np.cos(la1)*np.cos(la2)*np.sin((lo2-lo1)/2)**2; return 6371*2*np.arcsin(np.sqrt(a))
D=hv(S.lon.values[:,None],S.lat.values[:,None],st.LON.values[None],st.LAT.values[None])
S['stn']=st.STN.values[D.argmin(1)]; S['sdist']=D.min(1)
W['TM']=pd.to_datetime(W.TM); W['RN']=W.RN.fillna(0)
W=W.sort_values(['STN','TM'])
# winter 3-hourly precipitation: spread to the 2 previous hours
win=W.TM.dt.month.isin([11,12,1,2,3])
W['wet']=W.RN>0
for k in (1,2):
    sh=W.groupby('STN').wet.shift(-k).fillna(False).astype(bool)
    W.loc[win,'wet']=W.loc[win,'wet']|sh[win]
W['snow']=W.wet&(W.TA<=1); W['lowvis']=W.VS<100; W['cold']=W.TS<=0
W['key']=(W.TM-pd.Timedelta(hours=1))  # obs at h+1:00 covers hour h
W=W[['STN','key','wet','snow','lowvis','cold','TA']]
P['dt']=pd.to_datetime(P.date)+pd.to_timedelta(P.hour,'h')
P=P.merge(S[['avc','stn','route']],on='avc')
P=P.merge(W,left_on=['stn','dt'],right_on=['STN','key'],how='left').drop(columns=['STN','key'])
A=pd.read_csv(U+'사고_기상_통행량결합_2023_2025.csv'); A=A[A.AVC.notna()].copy()
A['avc']=A.AVC.str.strip(); A['date']=A.사고일자.str.replace('-',''); A['hour']=A.사고시간.str[:2].astype(int)
A['y']=1; A['ysl']=(A.사고원인=='졸음').astype(int); A['yd']=(A.사망>0).astype(int)
g=A.groupby(['avc','date','hour'])[['y','ysl','yd','사망','부상']].sum().reset_index()
n0=len(A); P=P.merge(g,on=['avc','date','hour'],how='left'); 
for c in ['y','ysl','yd','사망','부상']: P[c]=P[c].fillna(0).astype(int)
print('accidents in panel', P.y.sum(), 'of', n0, 'site-hours', len(P), 'weather missing', P.wet.isna().mean().round(4))
P['wd']=P.dt.dt.dayofweek; P['wkend']=(P.wd>=5).astype(int); P['month']=P.dt.dt.month; P['share']=P.trk/P.tot
P=P[P.tot>0]
P.to_pickle('panel.pkl'); S.to_csv('sites.csv',index=False)
print(P.describe().T[['mean','min','max']].round(3))
