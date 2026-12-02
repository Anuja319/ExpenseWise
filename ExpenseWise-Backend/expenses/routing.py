from django.urls import path
from .consumers import ExpenseNotificationConsumer

websocket_urlpatterns = [
    path(
        "ws/expenses/",
        ExpenseNotificationConsumer.as_asgi()
    ),
]