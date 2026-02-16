import pygame
import math
import sys
import datetime

pygame.init()
w, h = 1000, 600
screen = pygame.display.set_mode((w, h))
pygame.display.set_caption("Solar Powered House Simulation")

# Parameters
panel_angle = 30
sun_angle = -90
solar_intensity = 1000
panel_area = 2.0

font = pygame.font.SysFont(None, 30)
clock = pygame.time.Clock()
running = True

while running:
    for e in pygame.event.get():
        if e.type == pygame.QUIT:
            running = False

    # Sun movement
    sun_angle += 0.08
    if sun_angle > 90:
        sun_angle = -90

    sun_x = 500 + 400 * math.cos(math.radians(sun_angle))
    sun_y = 450 - 350 * math.sin(math.radians(sun_angle))

    # Sky color changes with sun
    sky_value = max(60, int(180 * math.sin(math.radians(sun_angle)) + 180))
    screen.fill((sky_value, sky_value, 255))

    # Draw sun
    pygame.draw.circle(screen, (255, 255, 0), (int(sun_x), int(sun_y)), 40)

    # Grass
    pygame.draw.rect(screen, (34, 139, 34), (0, 550, w, 50))

    # House body
    house_rect = pygame.Rect(350, 350, 300, 200)
    pygame.draw.rect(screen, (200, 180, 150), house_rect)

    # Roof
    roof_points = [(330, 350), (500, 250), (670, 350)]
    pygame.draw.polygon(screen, (150, 75, 0), roof_points)

    # Roof shingles effect
    for i in range(340, 670, 20):
        pygame.draw.line(screen, (100, 50, 0), (i, 350), (500, 250), 1)

    # Chimney
    pygame.draw.rect(screen, (120, 60, 40), (600, 270, 30, 80))

    # Door
    pygame.draw.rect(screen, (120, 70, 50), (480, 450, 60, 100))
    pygame.draw.circle(screen, (255, 215, 0), (535, 500), 5)  # Door knob

    # Path to door
    pygame.draw.rect(screen, (169, 169, 169), (500, 550, 40, -100))

    # Windows
    pygame.draw.rect(screen, (180, 220, 250), (380, 380, 60, 50))
    pygame.draw.rect(screen, (180, 220, 250), (560, 380, 60, 50))

    # Window panes
    pygame.draw.line(screen, (0, 0, 0), (380, 405), (440, 405), 2)
    pygame.draw.line(screen, (0, 0, 0), (410, 380), (410, 430), 2)
    pygame.draw.line(screen, (0, 0, 0), (560, 405), (620, 405), 2)
    pygame.draw.line(screen, (0, 0, 0), (590, 380), (590, 430), 2)

    # Solar panel base
    panel_base = (430, 305)
    panel_width = 120
    panel_height = 60

    # Smooth tracking: panel follows sun gradually
    if panel_angle < sun_angle:
        panel_angle += 0.5
    elif panel_angle > sun_angle:
        panel_angle -= 0.5

    # Panel corners based on angle
    dx = panel_width * math.cos(math.radians(panel_angle))
    dy = -panel_width * math.sin(math.radians(panel_angle))

    corner1 = panel_base
    corner2 = (panel_base[0] + dx, panel_base[1] + dy)
    corner3 = (corner2[0], corner2[1] - panel_height)
    corner4 = (panel_base[0], panel_base[1] - panel_height)

    pygame.draw.polygon(screen, (30, 30, 30), [corner1, corner2, corner3, corner4])

    # Solar power calculation
    sun_dir_x = math.cos(math.radians(sun_angle))
    sun_dir_y = -math.sin(math.radians(sun_angle))

    panel_normal_x = math.cos(math.radians(panel_angle))
    panel_normal_y = -math.sin(math.radians(panel_angle))

    dot = sun_dir_x * panel_normal_x + sun_dir_y * panel_normal_y
    dot = max(0, dot)

    # Prevent power when sun is below horizon
    if sun_angle <= 0:
        dot = 0

    power = solar_intensity * panel_area * dot
    efficiency = dot * 100

    # Current time
    current_time = datetime.datetime.now().strftime("%H:%M:%S")

    # Display text
    text1 = font.render(f"Panel Tilt: {int(panel_angle)}°", True, (0, 0, 0))
    text2 = font.render(f"Power Output: {int(power)} W", True, (0, 0, 0))
    text3 = font.render(f"Efficiency: {int(efficiency)} %", True, (0, 0, 0))
    text4 = font.render(f"Time: {current_time}", True, (0, 0, 0))

    screen.blit(text1, (30, 30))
    screen.blit(text2, (30, 70))
    screen.blit(text3, (30, 110))
    screen.blit(text4, (30, 150))

    pygame.display.flip()
    clock.tick(60)

pygame.quit()
sys.exit()