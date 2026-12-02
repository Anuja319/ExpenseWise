from channels.generic.websocket import AsyncJsonWebsocketConsumer


class ExpenseNotificationConsumer(AsyncJsonWebsocketConsumer):

    async def connect(self):
        # Get the authenticated user
        self.user = self.scope["user"]

        # Reject unauthenticated users
        if not self.user.is_authenticated:
            await self.close()
            return

        # Create a separate notification group for each user
        self.group_name = f"user_{self.user.id}"

        # Add this connection to the user's group
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )

        # Accept the WebSocket connection
        await self.accept()

    async def disconnect(self, close_code):
        # Remove the connection from the user's group
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )

    async def expense_notification(self, event):
        # Send the notification to the connected user
        await self.send_json({
            "type": "expense_notification",
            "message": event["message"],
            "expense": event.get("expense", {})
        })