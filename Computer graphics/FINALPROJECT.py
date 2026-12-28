import pygame
import math

pygame.init()

w, h = 1000, 600
screen = pygame.display.set_mode((w, h))
pygame.display.set_caption("Solar Powered House with Battery System")

panel_angle = 30
sun_angle = 250
solar_intensity = 1000
panel_area = 2.0

battery_capacity = 5000
battery_level = 2500
house_load = 400

font = pygame.font.SysFont(None, 28)
clock = pygame.time.Clock()


def update_sun():
    global sun_angle
    sun_angle += 0.10
    sun_angle %= 360

    sun_x = 500 + 400 * math.cos(math.radians(sun_angle))                                
    sun_y = 450 - 350 * math.sin(math.radians(sun_angle))

    is_day = 0 <= sun_angle <= 180
    return sun_x, sun_y, is_day


def draw_background(is_day):
    if is_day:
        sky_value = int(150 * math.sin(math.radians(sun_angle)) + 100)
        sky_value = max(0, min(255, sky_value))
        screen.fill((sky_value, sky_value, 255))
    else:
        screen.fill((20, 20, 60))


def draw_ground():
    pygame.draw.rect(screen, (34, 139, 34), (0, 550, w, 50))


def draw_house(is_day):
    global battery_level

    pygame.draw.rect(screen, (200, 180, 150), (350, 350, 300, 200))
    roof_points = [(330, 350), (500, 250), (670, 350)]
    pygame.draw.polygon(screen, (150, 75, 0), roof_points)

    pygame.draw.rect(screen, (120, 60, 40), (600, 270, 30, 80))
    pygame.draw.rect(screen, (120, 70, 50), (480, 450, 60, 100))
    pygame.draw.circle(screen, (255, 215, 0), (535, 500), 5)
    pygame.draw.rect(screen, (169, 169, 169), (500, 450, 40, 100))

    if is_day:
        window_color = (180, 220, 250)
    else:
        if battery_level > 0:
            window_color = (255, 255, 120)
        else:
            window_color = (60, 60, 60)

    pygame.draw.rect(screen, window_color, (380, 380, 60, 50))
    pygame.draw.rect(screen, window_color, (560, 380, 60, 50))

    pygame.draw.line(screen, (0, 0, 0), (380, 405), (440, 405), 2)
    pygame.draw.line(screen, (0, 0, 0), (410, 380), (410, 430), 2)
    pygame.draw.line(screen, (0, 0, 0), (560, 405), (620, 405), 2)
    pygame.draw.line(screen, (0, 0, 0), (590, 380), (590, 430), 2)


def draw_solar_panel():
    panel_base = (430, 305)
    panel_width = 120
    panel_height = 60

    dx = panel_width * math.cos(math.radians(panel_angle))
    dy = -panel_width * math.sin(math.radians(panel_angle))

    corner1 = panel_base
    corner2 = (panel_base[0] + dx, panel_base[1] + dy)
    corner3 = (corner2[0], corner2[1] - panel_height)
    corner4 = (panel_base[0], panel_base[1] - panel_height)

    pygame.draw.polygon(screen, (30, 30, 30), [corner1, corner2, corner3, corner4])


def calculate_solar_power(is_day):
    if is_day:
        sun_dir_x = math.cos(math.radians(sun_angle))
        sun_dir_y = -math.sin(math.radians(sun_angle))

        panel_normal_angle = panel_angle + 90
        panel_normal_x = math.cos(math.radians(panel_normal_angle))
        panel_normal_y = -math.sin(math.radians(panel_normal_angle))

        dot = sun_dir_x * panel_normal_x + sun_dir_y * panel_normal_y
        dot = max(0, dot)
    else:
        dot = 0

    solar_power = solar_intensity * panel_area * dot
    return solar_power


def update_battery(is_day, solar_power):
    global battery_level

    if is_day:
        battery_level += solar_power * 0.02
        battery_level = min(battery_level, battery_capacity)
        status = "Charging"
    else:
        if battery_level > 0:
            battery_level -= house_load * 0.02
            battery_level = max(0, battery_level)
            status = "Discharging"
        else:
            status = "Battery Empty"

    battery_percent = (battery_level / battery_capacity) * 100
    return status, battery_percent


def draw_text(solar_power, battery_percent, status, is_day):
    if is_day:
        text1 = font.render(f"Solar Power: {int(solar_power)} W", True, (0, 0, 0))
        text2 = font.render(f"Battery: {int(battery_percent)} %", True, (0, 0, 0))
        text3 = font.render(f"Status: {status}", True, (0, 0, 0))
       
    else:
        
        text1 = font.render(f"Solar Power: {int(solar_power)} W", True, (255,255,255))
        text2 = font.render(f"Battery: {int(battery_percent)} %", True, (255,255,255))
        text3 = font.render(f"Status: {status}", True, (255,255,255))

    screen.blit(text1, (30, 30))
    screen.blit(text2, (30, 65))
    screen.blit(text3, (30, 100))


running = True

while running:
    for e in pygame.event.get():
        if e.type == pygame.QUIT:
            running = False

    sun_x, sun_y, is_day = update_sun()

    draw_background(is_day)
    pygame.draw.circle(screen, (255, 255, 0), (int(sun_x), int(sun_y)), 40)

    draw_ground()
    draw_house(is_day)
    draw_solar_panel()

    solar_power = calculate_solar_power(is_day)
    status, battery_percent = update_battery(is_day, solar_power)

    draw_text(solar_power, battery_percent, status, is_day)

    pygame.display.flip()
    clock.tick(90)

pygame.quit()
