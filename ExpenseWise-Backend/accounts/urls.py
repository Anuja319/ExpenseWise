from django.urls import path
from . import views

urlpatterns = [
    path("register/", views.register, name="register"),
    path("login/", views.login, name="login"),
    path("logout/", views.logout, name="logout"),

    path(
        "websocket-ticket/",
        views.websocket_ticket,
        name="websocket_ticket",
    ),
]