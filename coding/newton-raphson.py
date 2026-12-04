import sympy as sp


x = sp.symbols('x')

f = 3*x - sp.cos(x) - 1


df = sp.diff(f, x)

def newton():
    x0 = float(input("Enter initial guess: "))
    e = float(input("Enter tolerable error: "))

    i = 0

    while True:
        fx = float(f.subs(x, x0))
        dfx = float(df.subs(x, x0))

        if dfx == 0:
            print("Derivative is zero. Method fails.")
            return

        x1 = x0 - fx / dfx

        print(f"Iteration {i}: x = {x1:.6f}")

        if abs(x1 - x0) < e:
            print(f"\nApproximate Root = {x1:.6f}")
            break

        x0 = x1
        i += 1

newton()
