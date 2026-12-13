"""Check each deliverable independently of the browser capture directory."""
from pathlib import Path
import json, subprocess, re, sys
import numpy as np

project=Path(__file__).resolve().parent.parent
root=project/"media"
def output(cmd):
    return subprocess.check_output(cmd,cwd=project)
def inspect(phone, small=False, swarm=False):
    timeline="swarm" if swarm else "slate"
    base='swarm' if swarm else 'teaser-vertical' if phone else 'teaser'
    path=root/('teaser-share.mp4' if small else base+'.mp4')
    if small:
        assert phone and path.stat().st_size < 10_000_000
        def audio_signature(source):
            return output(['ffmpeg','-v','error','-xerror','-i',str(source),'-vn','-c:a','copy','-f','hash','-hash','sha256','-'])
        assert audio_signature(path) == audio_signature(root/'teaser-vertical.mp4')
    cuts=json.loads(output(['node','-e','console.log(JSON.stringify(require("./teaser/'+timeline+'.cjs").list('+str(phone).lower()+')))']))
    length=sum(c['n'] for c in cuts)
    meta=json.loads(output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(path)]))
    assert meta['format']['tags']['title'].startswith("Age of Titans")
    v,a=meta['streams']
    expected=(720,1280) if small else (1080,1920) if phone else (1920,1080)
    assert (v['width'],v['height'])==expected
    assert (v['codec_name'],v['pix_fmt'],v['color_range'],v['color_space'],v['color_transfer'],v['color_primaries'])==('h264','yuv420p','tv','bt709','bt709','bt709')
    assert v['avg_frame_rate']=='30/1' and int(v['nb_frames'])==length
    assert a['codec_name']=='aac' and a['channels']==2 and a['sample_rate']=='48000'
    assert abs(float(v['duration'])-length/30)<.001 and abs(float(v['duration'])-float(a['duration']))<.024
    with open(path,'rb') as f:
        header=f.read(256*1024)
    assert 0<header.index(b'moov')<header.index(b'mdat')
    # Decode the entire file. The only dips to black are authored transitions.
    # At 160 px wide a cursor moving over the town can disappear in
    # downsampling. Evaluate local contrast as well as the frame mean.
    dims=(360,640) if phone else (640,360)
    longest=run=0
    fades=[next(c['first'] for c in cuts if c['name']==s) for s in (('verdict',) if swarm else ('town','verdict'))]+[length]
    cmd=['ffmpeg','-xerror','-v','error','-i',str(path),'-an','-vf','scale=%d:%d:flags=area'%dims,'-pix_fmt','gray','-f','rawvideo','-']
    with subprocess.Popen(cmd,stdout=subprocess.PIPE) as proc:
        for c in cuts:
            n=c['n']
            data=proc.stdout.read(n*dims[0]*dims[1])
            frames=np.frombuffer(data,'uint8').reshape(n,dims[0]*dims[1])
            slim=np.mean(frames,axis=1)
            dark=np.flatnonzero(slim<20)+c['first']
            assert all(min(abs(x-y) for y in fades)<14 for x in dark),dark
            diff=abs(np.diff(frames.astype('int16'),axis=0))
            changes=diff.mean(axis=1)
            local=diff.max(axis=1)
            for d,p in zip(changes,local):
                run=0 if d>.075 or p>8 else run+1
                longest=max(longest,run)
            assert changes.mean()>.125,c['name']
        assert not proc.stdout.read(1)
        assert proc.wait()==0
    assert longest<5,('Stalled video',longest)
    times=json.loads(output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','frame=pts_time','-of','json',str(path)]))
    ticks=np.array([float(p['pts_time']) for p in times['frames']])
    assert len(ticks)==length and np.max(abs(ticks-np.arange(length)/30))<.000002
    buf=subprocess.run(['ffmpeg','-nostats','-hide_banner','-xerror','-i',str(path),'-vn','-af','ebur128=peak=true','-f','null','-'],stderr=subprocess.PIPE,check=True).stderr.decode('utf-8')
    result=buf.split('Summary:')[-1]
    peak=float(re.search(r'Peak:\s*(-?[\d.]+)',result).group(1))
    lufs=float(re.search(r'I:\s*(-?[\d.]+)',result).group(1))
    assert -17<lufs<-13.5 and -5<peak<=-1,(peak,lufs)
    assert (root/(base+'.jpg')).stat().st_size>60000
    print(f'{path.name}  {length} frames  {length/30:g} s  {v["width"]}x{v["height"]}  {lufs} LUFS  {peak} dBTP  {path.stat().st_size/1e6:.1f} MB  {longest} consecutive near-static frames')
if __name__=='__main__':
    if '--swarm' not in sys.argv:
        inspect(False)
        inspect(True)
        inspect(True, small=True)
    if '--swarm' in sys.argv or (root/'swarm.mp4').is_file():
        inspect(False, swarm=True)
