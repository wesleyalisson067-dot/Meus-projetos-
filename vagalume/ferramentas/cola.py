import sys
from PIL import Image
o,c,*f=sys.argv[1:];c=int(c);I=[Image.open(x).convert('RGB') for x in f];w,h=I[0].size
W=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
for i,x in enumerate(I):W.paste(x,(w*(i%c),h*(i//c)))
W.save(o)
