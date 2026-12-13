"""Original cue for Age of Titans. A three-note cell migrates from tower bell
to strings, then bass horns. Timing is relative to the game's recorded frames.
The only recordings in the mix are the game's own Web Audio effects.
"""
import sys, os, json, math, subprocess
from pathlib import Path
from functools import lru_cache
import numpy as np
from numpy import sin, cos, exp, pi, clip, sqrt

phone='--phone' in sys.argv
swarm='--swarm' in sys.argv
slate='swarm' if swarm else 'slate'
root=Path(os.environ.get("LAST_WALL_MEDIA","/private/tmp/tlw-cut"))/("swarm" if swarm else "phone" if phone else "wide")
root.mkdir(exist_ok=True,parents=True)
cuts=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require("./teaser/'+slate+'.cjs").list('+('true' if phone else 'false')+')))'],cwd=Path(__file__).resolve().parent.parent))
point={c['name']:c['first']/30 for c in cuts}
end=(cuts[-1]['first']+cuts[-1]['n'])/30
R=48000
N=int(end*R)
TAU=2*pi
rng=np.random.default_rng(188932+int(phone))
def tline(sec):
    return np.arange(round(sec*R),dtype='f')/R
def hz(n):
    return 440*2**((n-69)/12)
def rise(t,a,b):
    a=clip((t-a)/(b-a),0,1)
    return a*a*(3-2*a)
def db(v):
    return 20*np.log10(np.maximum(v,1e-9))
def noisy(t,low=30,high=1e4,slant=.1):
    # Filter a fresh noise bed per voice instead of repeating a sample.
    n=1<<(len(t)-1).bit_length()
    f=np.fft.rfftfreq(n,1/R).astype('f')
    h=1/sqrt((1+(low/(f+.01))**6)*(1+(f/high)**6))
    h*=(1+f/1000)**(-slant)
    y=np.fft.irfft(np.fft.rfft(rng.standard_normal(n,dtype='f'))*h)[:len(t)]
    return y/(np.std(y)+.000001)
def bell_env(t,a,l):
    return (1-exp(-t/a))*exp(-l*t)
def apply_fades(y,begin=.001,last=.026):
    a=min(len(y)//3,round(R*begin)); b=min(len(y)//3,round(R*last))
    y[:a]*=np.linspace(0,1,a)
    y[-b:]*=np.linspace(1,0,b)
    return y
# Distinct sends let sub impacts stay tight while the strings and streets ring.
music,fx,air,send=[np.zeros((N,2),dtype='f') for _ in range(4)]
def play(sec,y,level=1,pan=0,wet=.18,bus=music):
    i=round(sec*R)
    a=max(0,-i); b=min(len(y),N-i)
    if b<=a:return
    samp=y[a:b]*level
    span=slice(i+a,i+b)
    if isinstance(pan,tuple):
        pan=np.linspace(*pan,len(y),dtype='f')[a:b]
    l=samp*sqrt((1-pan)*.5);r=samp*sqrt((1+pan)*.5)
    bus[span,0]+=l; bus[span,1]+=r
    if wet:
        send[span,0]+=l*wet;send[span,1]+=r*wet
def tower(sec,n=62,level=.16,pan=.18):
    # Irregular partials with slightly split modes on opposite sides.
    t=tline(5)
    for j in [-1,1]:
        y=np.zeros_like(t)
        for k,w,l in [(.5,.39,1.2),(1,.9,.84),(1.195,.46,1.23),(1.504,.36,1.46),(2.004,.48,1.26),(2.54,.21,2.2),(3.024,.143,2.4),(3.637,.092,3.75),(4.16,.06,3.5),(5.293,.03,6)]:
            y+=w*sin(TAU*t*(hz(n)*k+j*k**.706*.483)+rng.uniform(0,TAU))*exp(-t*l)
        y+=.135*noisy(t,420,4100)*exp(-71*t)
        play(sec+j*.002,apply_fades(y,.002),level*.61,pan+j*.33,.53)
def horn(sec,n,d,level=.11,port=.07,pan=0):
    # Slightly unstable, brassy, low ensemble. Harmonics open with the bell.
    t=tline(d+.47)
    amp=rise(t,-.01,min(d*.3,.094))*(1-rise(t,d*.795,d+.456))
    open=rise(t,.008,.13)*(1-.61*rise(t,.21,d+.16))
    for i in [-1,0,1]:
        f=hz(n)*[.994,1.,1.006][i+1]
        vib=sin(t*TAU*4.85+i*.9)*.033*rise(t,.157,d*.36)
        p=TAU*(f*(t+port*.104*exp(-t/.104))+vib)+i*1.6
        v=sin(p+.061*sin(p*1.983))
        body=sin(p*2+.03)+.366*sin(p*3+.2)+.243*sin(p*4+.38)
        y=.47*v+.38*body+.79*np.tanh((.83+2.2*open)*(v+.39*body+.163*sin(5*p)))
        y+=.051*noisy(t,130,1300)*open
        play(sec+i*.008,apply_fades(y*amp),level*.73,pan+i*.37,.34)
def bow(sec,n,d,level=.08,pan=0,short=False,bright=1):
    # Synthesize separate bow strokes and vibrato cycles for each player.
    t=tline(d+(.12 if short else .25))
    env=rise(t,0,min(.043 if short else .183,d*.38))*(1-rise(t,d*.57 if short else d*.81,t[-1]))
    env*=.85+.15*cos(TAU*(1.7*t+.007*n))
    voices=(-1,1) if short else (-2,-1,0,1,2)
    count=len(voices)
    for j in voices:
        f=hz(n)*(1+j*.00268+rng.uniform(-.0011,.0011))
        rate=rng.uniform(4.42,6.011)
        phase=rng.uniform(0,TAU)
        vib=.007*(1-exp(-7*t))*sin(TAU*rate*t+phase)
        wobble=.0018*sin(42*t+phase)+.0012*sin(4*t+1.6*phase)
        drag=-.008*exp(-31*t)
        path=(TAU*f/R)*np.cumsum(1+vib+wobble+drag,dtype='d')+phase
        # A dark cello and the brighter edge of the upper strings.
        k=np.arange(1,min(36,int(5250/f))+1,dtype='f')
        hs=f*k
        spec=1+1.23*exp(-((hs-422)/164)**2)+.49*exp(-((hs-1640)/481)**2)
        spec*=exp(-hs/(2300*bright))*k**(-1.02)
        table=np.zeros(2049,'complex64')
        table[1:len(k)+1]=spec*exp(1j*rng.uniform(-.26,.26,len(k)))
        wave=np.fft.irfft(table)
        wave/=np.std(wave)
        x=path*(len(wave)/TAU)
        ip=np.floor(x).astype('i')
        y=wave[ip%4096]+(x-ip)*(wave[(ip+1)%4096]-wave[ip%4096])
        y+=noisy(t,800,4300)*(.009+.07*exp(-32*t))
        y*=env
        play(sec+rng.uniform(-.009,.009),y.astype('f'),level/sqrt(count),clip(pan+j*.21,-.93,.93),.365)
def choir(sec,notes,d,level=.036):
    t=tline(d+.6)
    for i,n in enumerate(notes):
        f=hz(n)
        for side in [-1,1]:
            p=TAU*f*(1+side*.0031)*(t+.000155*sin(TAU*4.65*t+1.1*i))
            a=rise(t,0,.537)*(1-rise(t,.71*d,d+.59))
            y=np.zeros_like(t)
            for h in range(1, min(27,int(4700/f))):
                m=f*h
                form=.39/h+.787*exp(-((m-525)/111)**2)+.21*exp(-((m-883)/147)**2)+.051*exp(-((m-2533)/346)**2)
                y+=form*sin(p*h+rng.uniform(0,TAU))
            play(sec+i*.032,y*a,level,side*.58,.63)
def pluck(sec,n,level,pan=.28):
    t=tline(2)
    f=hz(n)
    y=np.zeros_like(t)
    for j in range(1,12):
        y+=sin(TAU*f*j*sqrt(1+.000162*j*j)*t+.6)*exp(-t*(2.03+j*.67))*sin(pi*.195*j)/j**.89
    y+=.112*noisy(t,700,4100)*exp(-121*t)
    play(sec,apply_fades(y,.003),level,pan,.482)
def drum(sec,strength=1,tone=56,pan=0,epic=False):
    # Skin, edge, stick and optional sub layer. Pitch drops as the skin relaxes.
    d=1.97 if epic else 1.15
    t=tline(d)
    y=np.zeros_like(t)
    for multiple,amp,decay in [(1,1,4),(1.51,.54,5.89),(2.094,.267,7.63),(2.82,.14,10.3),(3.27,.1,17),(4.13,.08,19)]:
        y+=amp*sin(TAU*tone*multiple*(t-.036*exp(-t/.033))+.09)*exp(-t*decay*(.717 if epic else 1))
    y+=noisy(t,123,720)*.58*exp(-23*t)+noisy(t,771,3900)*.146*exp(-92*t)
    y+=.17*noisy(t,39,189)*exp(-5*t)
    y=apply_fades(np.tanh(y*1.14),.0023)
    play(sec,y,.316*strength,pan,.231)
    if epic:
        y=sin(TAU*(37*t-1.62*exp(-13*t)))*bell_env(t,.018,2.58)
        play(sec+.011,apply_fades(y),strength*.21,0,.021)
def brush(sec,level,pan=.3):
    t=tline(.357)
    y=noisy(t,2100,8700)*bell_env(t,.002,32)
    y+=.341*noisy(t,500,1040)*bell_env(t,.001,26)
    play(sec,apply_fades(y),level,pan,.35)
def aircut(sec,d,amount=.14,pan=(-.66,.69),bright=True):
    t=tline(d); u=t/d
    env=rise(u,0,.57)*(1-rise(u,.54,1))
    lower=noisy(t,70,420)*(.345 if bright else .68)
    y=lower+noisy(t,388,3950 if bright else 1800)*(.31+.55*env)
    y+=noisy(t,4222,8222)*u*.191
    play(sec-.58*d,y*env,amount*.74,pan,.275,fx)
def rock(sec,level=1):
    drum(sec,1.31*level,52,0,True)
    t=tline(1.65)
    for side in [-1,1]:
        y=noisy(t,59,218)*bell_env(t,.019,2.94)+noisy(t,271,2453)*bell_env(t,.006,6.78)*.683
        play(sec,y,.118*level,side*.47,.23,fx)
    for j in range(36):
        u=(j/36)**1.82
        t=tline(.36)
        f=rng.uniform(179,1230)
        y=(.34*sin(t*TAU*f)*exp(-t*51)+.22*sin(t*TAU*f*1.54)*exp(-t*49)+.73*noisy(t,460,3782)*exp(-t*65))
        play(sec+.064+1.06*u,apply_fades(y),rng.uniform(.035,.125)*(1-u*.76)*level,rng.uniform(-.92,.92),.34,fx)
def metal(sec,level=.12,pan=.06):
    t=tline(.95)
    y=np.zeros_like(t)
    for f in [694,1146,1809,2442,3387,4521,5698,6521]:
        y+=sin(TAU*f*(t-.00041*exp(-82*t))+.2)*exp(-t*(4.8+f*.002))*(800/f)**.716
    y+=.88*noisy(t,1491,9984)*exp(-31*t)
    play(sec,apply_fades(y),level,pan,.49,fx)
def swell(to,d,level=.065):
    t=tline(d); u=t/d
    for side in [-1,1]:
        y=noisy(t,143,758)*.61+noisy(t,650,6817)*u*u*.482
        y+=sin(TAU*55*(t+.33*d*u**4))*.86
        play(to-d,apply_fades(y*u**2,.02,.009),level,side*.49,.31,air)

# Cue sheet. The two edits share a theme, with separate meter and orchestration.
if not swarm:
    omen=point['omen']; kick=point['kick']; town=point['town']; gate=point['doors']
    sortie=point['wings']; release=point['return']
silence=point['verdict']
final=point['title']
def start():
    # A reverse grain and brass intake fall into the footprint in the stone.
    drum(.014,1,54,-.04,True)
    horn(.02,26,kick+.23,.192,.152)
    horn(.052,33,kick+.19,.104,.133,-.18)
    choir(.066,[45,50,53],1.68,.045)
    aircut(kick-.03,.88,.118)
    swell(kick+.813,1.23,.106)
    rock(kick+.82,.897)
    tower(kick+.89,50,.179)
    # The same bell pitch hangs over a much smaller world.
    s=town
    for side in [-1,1]:
        t=tline(gate-s)
        y=noisy(t,161,5721)*.16+noisy(t,137,441)*.71
        play(s,apply_fades(y,.36,.66),.018,side*.84,.23,air)
    for j in range(7):
        when=s+.25+rng.uniform(.027,1.25)
        t=tline(.218)
        f=rng.uniform(2250,3140)
        y=sin(TAU*f*(t+.36*t*t+.0008*sin(t*34)))*np.sin(pi*t/t[-1])**2
        play(when,y,.014,rng.uniform(-.89,.91),.27,air)
    # Open fifth / flat sixth / dominant. The return of the flat sixth
    # marks the emergence of the pack at the gate.
    changes=([(s,1.5,[38,50,57,65]),(s+1.5,1.5,[34,50,53,62]),(s+3,1.5,[36,48,55,64]),(s+4.5,1.5,[33,45,52,61])]
             if phone else
             [(3,2,[38,50,57,65]),(5,2,[34,46,53,62]),(7,2,[41,48,57,65]),(9,1.5,[36,48,55,64]),(10.5,1.5,[33,45,52,61])])
    for at,d,notes in changes:
        for j,n in enumerate(notes):
            bow(at-.156+j*.042,n,d+.158,[.061,.036,.032,.024][j],[-.12,.42,-.43,.11][j],bright=.8)
        for j,n in enumerate([notes[1],notes[2],notes[3],notes[2]+12,notes[1]+12,notes[2],notes[1]+12,notes[2]+12][:int(d*4)]):
            pluck(at+.25*j,n,.196 if j%3==0 else .117,-.348 if j%2==0 else .37)
    if "order" in point:
        # Bell-accent the actual command and the crew's answer.
        for i in range(3):
            tap=point['order']+([.3,.965,1.294] if phone else [.54,1.49,1.88])[i]
            drum(tap,.24,142+i*24,-.19)
        tower(point['order']+(.98 if phone else 1.51),69,.087,-.29)
    for j in range(4):
        sec=point['build']+.019+[.0,.287,.596,.883][j]
        drum(sec,.173,169+19*(j%2),-.17)
        metal(sec+.005,.026 if j<3 else .063,-.38)
    # Hoof beats in loose groups of four, right to left with the horse.
    for j in range(3):
        for k,p in enumerate([0,.116,.185,.304]):
            at=point['rider']+j*.466+p
            t=tline(.148)
            y=(.49*noisy(t,496,2172)+sin(TAU*(194+34*(k%3))*t))*exp(-41*t)
            play(at,apply_fades(y),.152-(k%2)*.061,.26-.265*j,.292,fx)
    # The latch, the left and right gate leaves and the staggered landing.
    swell(gate-.08,1.38,.088)
    drum(gate-.49,.61,59)
    shift=gate+(.167 if phone else 0)
    metal(shift-.036,.087,.07)
    for side in [1,-1]:
        t=tline(.438)
        y=(noisy(t,97,721)*.51+noisy(t,1249,2970)*.117+sin(TAU*(171*t+19*t*t))*.26)
        play(shift,apply_fades(y,.06,.109),.153,(0.,side*.82),.217,fx)
        drum(shift+.262,.417,81,side*.43)
    tower(shift+.275,45,.25,-.19)
    horn(shift+.258,22,1.23,.157,.117)
    if not phone: horn(gate+1.763,21,1.688,.13,.136)
    for j in range(4 if phone else 6):
        drum(shift+.6+j*.476,.507+j*.032,55+10*(j%2),.22*(-1)**j)
    swell(sortie-.15,1.72,.127)
    aircut(sortie-.028,.79,.109,(-.9,.8))
    aircut(sortie+.397,.8,.085,(.86,-.76))

def battle():
    # A syncopated ostinato under the brass line, with a break for the cry.
    # Each tuple holds the downbeat, length, bass note, third, fifth and melody.
    bars=([(10,1.5,38,53,57,69),(11.5,1.5,36,52,55,67),(13,1,34,50,53,65),
           (14,1.5,31,46,50,62),(15.5,1,33,52,57,64),(16.5,1.5,34,50,53,65),
           (18,1,36,52,55,67),(19,2,38,53,57,69),(21,1.5,34,50,53,70),(22.5,1.5,33,49,52,69)]
          if phone else
          [(16,2,38,53,57,69),(18,2,36,52,55,67),(20,1,34,50,53,65),
           (21,1.5,34,50,53,65),(22.5,1.5,31,46,50,62),(24,1,33,52,57,64),
           (25,1.5,38,53,57,69),(26.5,1,36,52,55,67),(27.5,1.5,34,50,53,65),
           (29,1,36,52,55,67),(30,2.5,38,53,57,69),(32.5,1.5,34,50,53,70),(34,2,33,49,52,69)])
    for i,(at,d,base,third,fifth,top) in enumerate(bars):
        if phone:at+=1.5
        intensity=.81+.22*i/len(bars)
        gap=at==point['scream']
        if gap: intensity=.33
        if not gap:
            drum(at,1.06,51+i%3*4,0,i%3==0)
            drum(at+.023,.51,109,-.27*(-1)**i)
        if i>2 and not gap:
            for k in range(int(4*d)):
                accent=1 if k%3==0 else .39
                brush(at+.114+.25*k,.037*accent,(-1)**k*.41)
            if i>4:
                for j,n in enumerate([third+12,fifth+12,top,third+12][:int(2*d)]):
                    pluck(at+j*.5+.12,n,.071*(-.34*(j%2)+1),(-1)**i*.34)
        for j,delay in enumerate(np.arange(.25,d,.25)):
            if gap:continue
            strong=j%4 in (2,3)
            if strong or i%2==1 and j in (0,5):
                drum(at+delay+rng.uniform(-.014,.007),.55 if strong else .29,77+((i+j)%3)*17,(-1)**j*.34)
            if j%2==0:
                brush(at+delay,.031 if strong else .018,(-1)**i*.47)
        if not gap:
            horn(at-.035,base-12,d*.84,.135*intensity,.037)
            horn(at+.018,base,d*.77,.079*intensity,.051,.193)
        bow(at-.05,third,d+.02,.057*intensity,.341)
        bow(at+.04,fifth,d,.037*intensity,-.17)
        if i>len(bars)//2 or i<2:bow(at+.035,top,d*.87,.062*intensity,-.326)
        for j in range(round(d*4)):
            n=[base,base+12,base,base+7,base+12,base,base+7,base+12,base,base+7][j]
            bow(at+.25*j-.017,n,.17 if j%3!=0 else .223,(.136 if j%3==0 else .086)*intensity,.12*(j%3-1),True)
            if j%3==0 or i>=len(bars)-4:
                bow(at+.25*j+.017,top-(12 if j%2 else 0),.116,.063*intensity,-.44,True)
        if (i%3==0 or i==len(bars)-2) and not gap:
            choir(at-.2,[third,fifth,top],d+.17,.041)
    rock(point['charge']+1.369,.764)
    # A humanlike cry built out of slowly sliding formants.
    t=tline(1.39)
    p=TAU*(233*t-5*sin(t*1.6)+.055*sin(47*t))
    cry=(sin(p)+.72*sin(1.99*p)+.51*sin(p*3)+.4*sin(4*p)+.192*sin(7*p))
    cry*=(1+noisy(t,40,110)*.11)*rise(t,0,.213)*(1-rise(t,.26,1.39))
    play(point['scream']+.406,cry,.066,-.05,.86,fx)
    aircut(point['leap']+.138,.89,.118,(.72,-.91))
    aircut(point['leap']+1.17,.796,.079,(.524,-.743))
    aircut(point['cart']+.33,.773,.077,(-.35,.52),False)
    if not phone:
        metal(point['cut']+.743,.15,.18)
        for j in range(6):drum(point['cut']+1.16+j*.082,.267,148+21*(j%3),.15-j*.127)
    aircut(point['hit']+.246,.878,.172,(.65,-.76),False)
    rock(point['hit']+1.019,1.055)
    metal(point['mask']+.126,.092,.236)
    tower(point['mask'],62,.185,.17)
    for i in range(16):
        at=point['span']+.492+i*.04
        pluck(at,([62,69,74,77,81,86][i%6]),.083,(i%7-3)*.235)
    aircut(point['span']+.768,1.098,.137,(-.74,.85))
    swell(point['duel'],1.26,.099)
    for at in [point['duel']+.32,release+.152,release+.752,release+1.227]:
        aircut(at,.498,.123,(.83,-.75))
    for j in range(2 if phone else 3):
        metal(release+.77+j*.48,.137,(-1)**j*.5)
    for i in range(5):
        drum(silence-.99+[.0,.254,.487,.616,.736][i],.6+i*.099,68+(i%3)*22,(-1)**i*.23)
    swell(silence-.125,1.67,.144)

def landing():
    # A brief vacuum before the Colossal returns. Land the chord on the crest.
    a=silence
    t=tline(final-a)
    sub=sin(TAU*39*t)*bell_env(t,.019,1.7)
    play(a,apply_fades(sub),.247,0,0,air)
    for side in [-1,1]:
        breath=noisy(t,103,1544)*rise(t,0,.383)*(1-rise(t,.433,final-a))
        play(a,breath,.027,side*.59,.44,air)
    swell(final-.01,.89,.094)
    drum(final+.013,1.27,51,0,True)
    metal(final+.017,.112,-.163)
    for n,v,d in [(26,.25,1.74),(33,.143,1.64),(38,.102,1.51),(50,.073,1.43)]:
        horn(final,n,d,v,.056)
    tower(final+.096,50,.282,.217)
    choir(final-.17,[50,57,62,65,69],2.02,.055)
    bow(final+.035,62,1.74,.066,-.243)
    for j,n in enumerate([62,69,74]):
        pluck(final+.77+j*.239,n,.151,-.38+.386*j)

def north_gate():
    # Prance in three uneven pulses, tightening into an even charge at the gate.
    hit,shut,go=point['stampede'],point['shutter'],point['call']+28/30
    drum(.012,.94,49,0,True)
    horn(.019,26,1.81,.162,.13)
    horn(.042,33,1.74,.098,.16,-.22)
    tower(.097,62,.134,-.27)
    for j,(at,pitch) in enumerate([(0,38),(.35,41),(.7,45),(1.4,39),(2.1,38)]):
        side=.4*(-1)**j
        bow(at,pitch,.41,.135,side,True)
        drum(at,.671,74 if j%2 else 61,side)
        if j>2:
            metal(at,.076,-side)
            aircut(at-.193,.356,.083,(side,-side))
    # A pitch-bent breath under the grin, synthesized entirely from formants.
    for j in range(3):
        t=tline(.407)
        path=TAU*((112-j*9)*t+1.36*sin(t*13))
        p=(.48*sin(path)+.86*sin(path*1.999)+.53*sin(3.02*path)+.31*sin(4.03*path))
        p=(p+.42*noisy(t,346,1623))*rise(t,0,.071)*(1-rise(t,.079,.36))
        play(.189+j*.319,p,.067-.009*j,.123,.71,fx)
    swell(hit,.654,.11)
    for down,n,d,l in [(hit,26,1.2,.207),(hit+1.2,29,1.2,.187),(shut,27,1.24,.154)]:
        horn(down,n,d,l,.104)
        horn(down+.043,n+7,d*.88,l*.55,.086,-.14)
        drum(down,.941,53,0,True)
        for j in range(4):
            pan=(-1)**j*.43
            bow(down+.3*j,n+12+(7 if j==2 else 0),.278,.127,pan,True)
            drum(down+.289*j,.469,72+16*(j%2),pan)
    choir(hit,[45,50,53,57],2.43,.048)
    # Latch, carriage rattle, both leaves slamming together.
    latch=shut+39/30
    for side in [-1,1]:
        t=tline(.391)
        drag=noisy(t,94,720)*.57+noisy(t,1196,3134)*.14+.244*sin(TAU*(147*t+102*t*t))
        play(latch,apply_fades(drag,.033,.112),.138,(.76*side,.016*side),.37,fx)
    metal(latch,.128,.2)
    slam=latch+.253
    drum(slam,1.163,52,0,True)
    rock(slam,.675)
    tower(slam+.023,50,.182,-.114)
    pluck(go,74,.131)
    aircut(go-.052,.711,.123,(-.7,.4))
    swell(point['sortie']-.11,1.16,.107)
    # The scouts answer the bell in D minor. Accelerate under the wire pass.
    for index,(start,lo,top,d) in enumerate([(point['call'],26,57,2),(point['sortie'],34,62,1.6),
          (point['pass'],29,65,1.1),(point['pass']+1.1,33,64,1.1),(point['escape'],33,69,1.4)]):
        count=4 if index>1 else 6
        drum(start,.913,54,.133,True)
        horn(start+.028,lo,d,.172,.08)
        bow(start,top,d,.079,-.31)
        choir(start,[top-12,top-5,top],d,.037)
        for j in range(count):
            side=(-1)**j*.49
            at=start+j*d/count
            bow(at,lo+12+[0,7,12,7,0,7][j],.263,.129,side,True)
            drum(at,.438+.241*(j%3==0),66+19*(j%2),-.37*side)
            brush(at+.104,.041,-side)
    for j,(a,d) in enumerate([(point['sortie'],.769),(point['pass']+.054,.691),(point['pass']+1.08,.621),
             (point['escape']+.11,.622)]):
        side=(-1)**j*.73
        aircut(a-.203,d,.118,(side,-side))
        metal(a+.113,.077,-.26*side)

def render():
    if swarm:north_gate()
    else:start(); battle()
    landing()
    for c in cuts:
        name=c['name']
        path=root/(name+'.f32')
        if not path.exists() and '--demo' in sys.argv:continue
        track=np.fromfile(path,dtype='f').reshape(-1,2)
        assert np.isfinite(track).all() and np.max(np.abs(track))>.007,name
        assert len(track)==c['n']*1600+round(.6*R),name
        pos=c['first']*1600
        s=slice(pos,min(pos+len(track),N))
        level=.03 if name=="title" else 1.5 if name in ['duel','cut','rider','build','trade','order','return'] else .83
        fx[s]+=track[:s.stop-pos]*level
    # Early reflections followed by frequency-dependent tails, stereo convolution.
    room=np.zeros_like(music)
    for channel in [0,1]:
        t=tline(2.88)
        impulse=(noisy(t,470,7034)*exp(-5.4*t)+noisy(t,121,1953)*exp(-3.44*t)*1.29+noisy(t,58,636)*exp(-2.83*t)*.73)*rise(t,.021,.108)
        impulse*=.747/np.linalg.norm(impulse)
        for ms,volume in [(29,.383),(53,.318),(91,.226),(164,.198)]:
            impulse[round((ms+rng.uniform(-4,4))*.001*R)]+=volume
        size=1<<(N+len(t)).bit_length()
        room[:,channel]=np.fft.irfft(np.fft.rfft(impulse,size)*np.fft.rfft(send[:,channel]+.266*send[:,1-channel],size))[:N]
    timeline=tline(end)
    drop=(1-.925*rise(timeline,silence-.122,silence-.019)*(1-rise(timeline,final-.25,final-.023)))[:,None]
    mix=(music+fx*1.043)*drop+air+room*.495
    mix*=rise(timeline,0,.016)[:,None]*(1-rise(timeline,end-1.132,end-.024))[:,None]
    for a,name in [(music,'music'),(fx,'fx'),(room,'hall'),(mix,'pre-master')]:
        print(name,'peak',round(float(db(abs(a).max())),2),'rms',round(float(db(sqrt(np.mean(a*a)))),2))
    # Low-cut infrasonic content and tame the very loudest transients.
    for j in range(2):
        x=np.fft.rfft(mix[:,j])
        f=np.fft.rfftfreq(N,1/R)
        response=(1+(26/(f+.0001))**8)**-.5
        response*=1-.14*exp(-((f-142)/110)**2)+.09*exp(-((f-2700)/1900)**2)
        mix[:,j]=np.fft.irfft(x*response)
    out=np.tanh(mix*1.161)*.88
    assert len(out)==N and np.isfinite(out).all()
    out.astype('<f4').tofile(root/'score.f32')
    print('Finished',end,'seconds',root/'score.f32')
if __name__=='__main__':render()
