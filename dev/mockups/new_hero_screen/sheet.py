from PIL import Image
im=Image.new('RGB',(3*870+10,1884),'#555')
for i in range(3): im.paste(Image.open(f's{i+1}.png').convert('RGB').resize((860,1864),Image.LANCZOS),(10+i*870,10))
im.save('sheet.jpg',quality=92)
