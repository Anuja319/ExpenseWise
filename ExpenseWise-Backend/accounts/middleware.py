from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from django.core import signing


User = get_user_model()


@database_sync_to_async
def get_user_from_id(user_id):
    try:
        return User.objects.get(
            id=user_id,
            is_active=True
        )
    except User.DoesNotExist:
        return AnonymousUser()


class WebSocketTicketAuthMiddleware:

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):

        query_string = scope.get("query_string", b"").decode()

        query_params = parse_qs(query_string)

        tickets = query_params.get("ticket", [])

        user = AnonymousUser()

        if len(tickets) == 1:
            try:
                ticket_data = signing.loads(
                    tickets[0],
                    salt="expensewise.websocket",
                    max_age=60,
                )

                user = await get_user_from_id(
                    ticket_data["user_id"]
                )

            except (
                signing.BadSignature,
                KeyError,
                TypeError,
                ValueError,
            ):
                user = AnonymousUser()

        scope["user"] = user

        return await self.app(scope, receive, send)