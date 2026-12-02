import os

from django.core.asgi import get_asgi_application

from channels.routing import ProtocolTypeRouter, URLRouter

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

django_asgi_app = get_asgi_application()

from expenses.routing import websocket_urlpatterns
from accounts.middleware import WebSocketTicketAuthMiddleware


application = ProtocolTypeRouter({

    # Normal HTTP requests
    "http": django_asgi_app,

    # Authenticated WebSocket connections
    "websocket": WebSocketTicketAuthMiddleware(
        URLRouter(websocket_urlpatterns)
    ),

})