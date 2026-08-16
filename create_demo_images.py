from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

folder = Path(__file__).resolve().parent
projects = [
    ('portfolio-demo.jpg', 'Portfolio Website', 'Responsive portfolio design'),
    ('calculator-demo.jpg', 'Calculator App', 'Interactive JS calculator'),
    ('snake-game-demo.jpg', 'Snake Game', 'Classic snake gameplay'),
    ('email-automation-demo.jpg', 'Email Automation', 'Automated email workflow')
]

for name, title, subtitle in projects:
    path = folder / name
    img = Image.new('RGB', (1200, 720), (20, 30, 50))
    draw = ImageDraw.Draw(img)
    try:
        title_font = ImageFont.truetype('arial.ttf', 68)
        subtitle_font = ImageFont.truetype('arial.ttf', 36)
        label_font = ImageFont.truetype('arial.ttf', 28)
    except OSError:
        title_font = ImageFont.load_default()
        subtitle_font = ImageFont.load_default()
        label_font = ImageFont.load_default()

    draw.rectangle([40, 40, 1160, 680], fill=(15, 23, 42), outline=(34, 211, 238), width=8)
    draw.rectangle([68, 72, 1132, 190], fill=(15, 23, 42))
    title_box = draw.textbbox((0, 0), title, font=title_font)
    w, h = title_box[2] - title_box[0], title_box[3] - title_box[1]
    draw.text(((1200 - w) / 2, 90), title, fill=(56, 189, 248), font=title_font)
    subtitle_box = draw.textbbox((0, 0), subtitle, font=subtitle_font)
    sub_w, sub_h = subtitle_box[2] - subtitle_box[0], subtitle_box[3] - subtitle_box[1]
    draw.text(((1200 - sub_w) / 2, 190), subtitle, fill=(148, 163, 184), font=subtitle_font)
    draw.rectangle([120, 270, 1080, 620], fill=(13, 25, 41))
    for i in range(5):
        y = 300 + i * 52
        draw.rectangle([140, y, 1060, y + 32], fill=(24, 42, 66))
    draw.text((140, 310), 'Live demo preview', fill=(56, 189, 248), font=label_font)
    draw.text((140, 360), 'Using modern frontend UI', fill=(148, 163, 184), font=label_font)
    draw.text((140, 410), 'Optimized for desktop & mobile', fill=(148, 163, 184), font=label_font)
    draw.text((140, 460), 'Clean, polished interface', fill=(148, 163, 184), font=label_font)
    draw.text((140, 510), 'Project image for portfolio', fill=(148, 163, 184), font=label_font)
    draw.text((140, 560), 'Self-created demo', fill=(34, 211, 238), font=label_font)
    img.save(path, 'JPEG', quality=90)
    print('Generated', name)
