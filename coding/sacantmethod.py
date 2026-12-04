from math import *

def f(x):
    return x*x*x - 2*x - 5

def calcu(a, b):
    e = 0.0001
   
    if f(a)==f(b):
        print("ERROR")

    if f(a) * f(b) > 0:
        print("No root in this interval")
        return

    for i in range(10):
        c = (a*f(b) - b*f(a)) / (f(b) - f(a))
        i=i+1

        if abs(f(c)) < e:
            print("Final Root =", c)
            return

        if f(a) * f(c) < 0:
            b = c
        else:
            a = c

    print("Approx Root =", c)

x = float(input("ENTER the value of a: "))
y = float(input("ENTER the value of b: "))

calcu(x, y)