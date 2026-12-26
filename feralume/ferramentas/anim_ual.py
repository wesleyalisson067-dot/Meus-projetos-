import bpy,sys,numpy as np
M=sys.argv[1];O=sys.argv[2]
W=np.array([[-1,0,0],[0,0,1],[0,1,0.]])
for f in ['UAL1_Standard','UAL2_Standard']:
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=f'{M}/{f}.fbx')
    a=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];nm=[b.name for b in a.data.bones];sc=bpy.context.scene
    out=dict(ossos=np.array(nm));mw=a.matrix_world
    def rp(ms):
        m=np.array(ms);G=np.einsum('ij,njk->nik',W,m[:,:3,:3]);G/=np.linalg.norm(G,axis=1,keepdims=True);return G,(m[:,:3,3]@W.T)
    out['Rm'],out['RP']=rp([mw@b.matrix_local for b in a.data.bones])
    for act in bpy.data.actions:
        a.animation_data.action=act
        try:a.animation_data.action_slot=act.slots[0]
        except Exception as e:print(e)
        G=[];P=[]
        for fr in range(int(act.frame_range[0]),int(act.frame_range[1])+1):
            sc.frame_set(fr);g,p=rp([mw@a.pose.bones[n].matrix for n in nm]);G.append(g);P.append(p)
        c=act.name.split('|')[-1];out[c+'/Gm']=np.array(G,np.float32);out[c+'/P']=np.array(P,np.float32)
    np.savez(f'{O}/{f[:4]}.npz',**out);print(f,len(out))
