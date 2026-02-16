
import pygame
import sys
from math import *

pygame.init()

w,h=(800,600)
screen=pygame.display.set_mode((w,h))
clock = pygame.time.Clock()

white=(255,255,255)
black=(0,0,0)
red=(255,0,0)
blue=(0,0,255)
green=(0,255,0)

def translation(x1,y1,x2,y2,tx,ty):
    pygame.draw.line(screen, white, (x1,y1), (x2,y2), 3)
    x1=x1+tx
    y1=y1+ty
    x2=x2+tx
    y2=y2+ty
    print(x1,y1,x2,y2)
    pygame.draw.line(screen, red, (x1,y1), (x2,y2), 3)

def scaling(x1,y1,x2,y2,sx,sy):
    pygame.draw.line(screen, white, (x1,y1), (x2,y2), 3)
    x1=x1*sx
    y1=y1*sy
    x2=x2*sx
    y2=y2*sy
    print(x1,y1,x2,y2)
    pygame.draw.line(screen, green, (int(x1),int(y1)), (int(x2),int(y2)), 3)
    


def rotation(x1,y1,x2,y2,angle):
    rad = radians(angle)
    pygame.draw.line(screen, white, (x1,y1), (x2,y2), 3)
    x = x2 - x1
    y = y2 - y1

    xr = x * cos(rad) - y * sin(rad)
    yr = x * sin(rad) + y * cos(rad)

    x2r = x1 + xr
    y2r = y1 + yr
    print(int(x2r),int(y2r))
    pygame.draw.line(screen,blue,(x1, y1),(int(x2r), int(y2r)),3)

def main():
    while True:
        for event in pygame.event.get():
            if event.type==pygame.QUIT:
                pygame.quit()
                sys.exit()

        screen.fill(black)
        translation(200,200,300,300,50,25)
        scaling(300,50,400,50,1.5,1.5)
        rotation(0,0,100,100,30)
        clock.tick(10)
        pygame.display.flip()

if __name__ == "__main__":
    main()