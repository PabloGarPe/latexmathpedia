"""De la recta secante a la tangente. Cómo generarlo: docs/animaciones/README.md."""

from manim import (
    DOWN, LEFT, RIGHT, UP, WHITE,
    Axes, Create, DashedLine, Dot, FadeIn, FadeOut, Line, MathTex, Scene, Text, Transform,
    ValueTracker, VGroup, Write, always_redraw, config, rate_functions,
)

config.background_color = "#0f172a"
AZUL, NARANJA, AMARILLO = "#60a5fa", "#fb923c", "#facc15"
FUENTE = "DejaVu Sans"


def f(x: float) -> float:
    return 0.5 * x * x


class SecanteTangente(Scene):
    def construct(self):
        a = 1.0
        h = ValueTracker(2.0)

        ejes = Axes(x_range=[-1, 4, 1], y_range=[-1, 6, 1], x_length=7, y_length=6, tips=False,
                    axis_config={"color": "#94a3b8", "stroke_width": 2}).to_edge(LEFT, buff=0.6)
        curva = ejes.plot(f, x_range=[-1, 3.4], color=AZUL, stroke_width=5)
        etiqueta = MathTex(r"f(x)=\tfrac{1}{2}x^2", color=AZUL).scale(0.8).next_to(ejes.c2p(3.3, f(3.3)), LEFT, buff=0.35)

        def pendiente() -> float:
            return (f(a + h.get_value()) - f(a)) / h.get_value()

        def recta():
            m = pendiente()
            y = lambda x: f(a) + m * (x - a)
            izquierda = max(-1, a + (-1 - f(a)) / m)
            derecha = min(4, a + (6 - f(a)) / m)
            return Line(ejes.c2p(izquierda, y(izquierda)), ejes.c2p(derecha, y(derecha)), color=NARANJA, stroke_width=4)

        p = Dot(ejes.c2p(a, f(a)), color=AMARILLO, radius=0.09)
        letra_p = MathTex("P", color=AMARILLO).scale(0.8).next_to(p, UP + LEFT, buff=0.1)
        q = always_redraw(lambda: Dot(ejes.c2p(a + h.get_value(), f(a + h.get_value())), color=NARANJA, radius=0.09))
        letra_q = always_redraw(lambda: MathTex("Q", color=NARANJA).scale(0.8).next_to(q, RIGHT, buff=0.15))
        secante = always_redraw(recta)
        base = always_redraw(lambda: DashedLine(ejes.c2p(a, f(a)), ejes.c2p(a + h.get_value(), f(a)), color=WHITE, stroke_width=2))
        altura = always_redraw(lambda: DashedLine(ejes.c2p(a + h.get_value(), f(a)), ejes.c2p(a + h.get_value(), f(a + h.get_value())), color=WHITE, stroke_width=2))
        letra_h = always_redraw(lambda: MathTex("h").scale(0.7).next_to(base, DOWN, buff=0.12))

        cociente = MathTex(r"m=\frac{f(a+h)-f(a)}{h}").scale(0.95).to_edge(RIGHT, buff=0.7).shift(UP * 1.8)
        # Las cifras van con Text y no con MathTex: cambian en cada fotograma y así no se compila LaTeX cada vez.
        def cifra(valor: float, color: str):
            return Text(f"{valor:.2f}".replace(".", ","), font=FUENTE, font_size=30, color=color)

        nombre_h = MathTex("h=").next_to(cociente, DOWN, buff=0.7).shift(LEFT * 0.6)
        nombre_m = MathTex("m=", color=NARANJA).next_to(nombre_h, DOWN, buff=0.4, aligned_edge=RIGHT)
        valor_h = always_redraw(lambda: cifra(h.get_value(), WHITE).next_to(nombre_h, RIGHT, buff=0.18))
        valor_m = always_redraw(lambda: cifra(pendiente(), NARANJA).next_to(nombre_m, RIGHT, buff=0.18))
        cifras = VGroup(nombre_h, nombre_m)

        self.play(Create(ejes), run_time=0.8)
        self.play(Create(curva), FadeIn(etiqueta), run_time=1.2)
        self.play(FadeIn(p, letra_p), FadeIn(q, letra_q), run_time=0.6)
        self.play(Create(secante), run_time=0.8)
        self.play(FadeIn(base, altura, letra_h), Write(cociente), FadeIn(cifras, valor_h, valor_m), run_time=1.0)
        self.wait(0.8)
        self.play(h.animate.set_value(1.0), run_time=1.5)
        self.wait(0.3)
        self.play(FadeOut(letra_h), run_time=0.2)
        self.play(h.animate.set_value(0.001), run_time=3.5, rate_func=rate_functions.ease_in_out_sine)
        self.play(FadeOut(base, altura, q, letra_q), run_time=0.4)
        limite = MathTex(r"f'(a)=\lim_{h\to 0}\frac{f(a+h)-f(a)}{h}").scale(0.85).move_to(cociente).to_edge(RIGHT, buff=0.4)
        fin = Text("En el límite, la secante es la tangente", font=FUENTE, font_size=22, color=NARANJA).next_to(cifras, DOWN, buff=0.7).to_edge(RIGHT, buff=0.5)
        self.play(Transform(cociente, limite), run_time=1.0)
        self.play(FadeIn(fin), run_time=0.5)
        self.wait(1.8)
