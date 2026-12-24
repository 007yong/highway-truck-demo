import json, gzip, numpy as np, pandas as pd, calendar, os
w=json.load(open('site/data/wx_hours.json')); S=w['stns']; N=len(S); si={s:j for j,s in enumerate(S)}
df=pd.read_csv('/mnt/user-data/uploads/예방의학교실_교통량/기상청_ASOS/ASOS_시간_2023_2025.csv.gz',encoding='utf-8-sig',usecols=['TM','STN','TA','RN','VS','SD_HR3','SD_TOT','TS','WC'])
df=df[df.STN.isin(si)]
t=pd.to_datetime(df.TM)
df=df.assign(t=t).sort_values(['STN','t']).reset_index(drop=True); t=df.t
# 겨울(11~3월)에 3시간 누적으로 보고된 강수는 앞 2시간에 나눠 넣는다
g=df.groupby('STN').RN
p1,p2=g.shift(1),g.shift(2); tp1,tp2=df.groupby('STN').t.shift(1),df.groupby('STN').t.shift(2)
win=t.dt.month.isin([11,12,1,2,3])
spread=win&df.RN.gt(0)&p1.isna()&p2.isna()&((t-tp2)==pd.Timedelta(hours=2))
v=(df.RN/3).where(spread)
RN=df.RN.copy(); RN[spread]=v[spread]
idx=df.index[spread]
RN.loc[idx-1]=v[spread].values; RN.loc[idx-2]=v[spread].values
df['RN']=RN
df['y']=t.dt.year; df['m']=t.dt.month; df['hi']=(t.dt.day-1)*24+t.dt.hour; df['j']=df.STN.map(si)
ta=np.where(df.TA.isna(),255,np.clip(np.round(df.TA.fillna(0))+64,0,254)).astype(np.uint8)
rn=np.clip(np.round(df.RN.fillna(0)*4),0,254).astype(np.uint8)
trace=(df.RN.isna()|(df.RN==0))&df.WC.between(50,99)
rn=np.where(trace&(rn==0),1,rn).astype(np.uint8)
vs=np.where(df.VS.isna(),255,np.clip(np.round(df.VS.fillna(0)/10),0,250)).astype(np.uint8)
fl=(((df.SD_HR3.fillna(0)>0)|(df.SD_TOT.fillna(0)>0)).astype(np.uint8)*1 | ((df.TS.fillna(99)<=0).astype(np.uint8)*4)).astype(np.uint8)
wc=np.where(df.WC.isna(),255,np.clip(df.WC.fillna(0),0,254)).astype(np.uint8)
df['ta'],df['rn'],df['vs'],df['fl'],df['wc']=ta,rn,vs,fl,wc
os.makedirs('sat/wx',exist_ok=True); tot=0
for (y,m),g in df.groupby(['y','m']):
    H=calendar.monthrange(y,m)[1]*24
    a=np.zeros((H,N,5),np.uint8); a[:,:,0]=255; a[:,:,2]=255
    a[g.hi.values,g.j.values]=np.stack([g.ta,g.rn,g.vs,g.fl,g.wc],1)
    b=gzip.compress(a.tobytes(),9); open(f'sat/wx/{y}{m:02d}.bin.gz','wb').write(b); tot+=len(b)
print('months',df.groupby(['y','m']).ngroups,'total KB',tot//1024)
# verify vs packed accident hours
import base64
u=np.frombuffer(base64.b64decode(w['b64']),np.uint8).reshape(len(w['hours']),N,5)
bad=0
for i,k in enumerate(w['hours'][:400]):
    y,m,d,h=int(k[:4]),int(k[4:6]),int(k[6:8]),int(k[8:10])
    a=np.frombuffer(gzip.decompress(open(f'sat/wx/{y}{m:02d}.bin.gz','rb').read()),np.uint8).reshape(-1,N,5)
    if not np.array_equal(a[(d-1)*24+h],u[i]): bad+=1; 
    if bad==1 and not np.array_equal(a[(d-1)*24+h],u[i]): print(k, a[(d-1)*24+h][:3].tolist(), u[i][:3].tolist())
print('mismatch hours',bad,'of 400')
