from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.renderers import JSONRenderer

from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

import json

from .models import Expense
from .serializers import ExpenseSerializer


class ExpenseViewSet(viewsets.ModelViewSet):

    serializer_class = ExpenseSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Expense.objects.filter(
            user=self.request.user
        ).order_by("-date", "-id")

    def send_notification(self, action, expense):

        channel_layer = get_channel_layer()

        group_name = f"user_{self.request.user.id}"

        expense_data = json.loads(
            JSONRenderer().render(
                ExpenseSerializer(
                    expense,
                    context={"request": self.request}
                ).data
            )
        )

        async_to_sync(channel_layer.group_send)(
            group_name,
            {
                "type": "expense_notification",
                "message": f"Expense {action} successfully.",
                "expense": expense_data,
            }
        )

    def perform_create(self, serializer):
        expense = serializer.save(user=self.request.user)
        self.send_notification("created", expense)

    def perform_update(self, serializer):
        expense = serializer.save()
        self.send_notification("updated", expense)

    def perform_destroy(self, instance):
        self.send_notification("deleted", instance)
        instance.delete()