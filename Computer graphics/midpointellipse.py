def midpoint_ellipse_regions(xc,yc,rx, ry):
    x = 0
    y = ry

    rx2 = rx*rx
    ry2 = ry*ry

    p1 = ry2 - (rx2 * ry) + (0.25 * rx2)

    print("Region 1 coordinates:")
    while 2*ry2*x < 2*rx2*y:
        print(x+xc, y+yc)

        if p1 < 0:
            x = x + 1
            y = y
            p1 = p1 + 2*ry2*x + ry2
        else:
            x = x + 1
            y = y - 1
            p1 = p1 + 2*ry2*x - 2*rx2*y + ry2

    p2 = (ry2 * (x + 0.5) * (x + 0.5)) + (rx2 * (y - 1) * (y - 1)) - (rx2 * ry2)

    print("\nRegion 2 coordinates:")
    while y >= 0:
        print(x+xc, y+yc)

        if p2 > 0:
            x = x
            y = y - 1
            p2 = p2 + rx2 - 2*rx2*y
        else:
            x = x + 1
            y = y - 1
            p2 = p2 + 2*ry2*x - 2*rx2*y + rx2
midpoint_ellipse_regions(10,10,10,5)