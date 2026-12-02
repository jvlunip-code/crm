from django.db.models import Count
from rest_framework import filters, viewsets, status
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import Customer, CustomerAddress, CustomerContact, Tag
from .serializers import (
    CustomerAddressSerializer,
    CustomerContactSerializer,
    CustomerSerializer,
    CustomerSuggestionSerializer,
    TagSerializer,
)


SUGGEST_MIN_LENGTH = 2
SUGGEST_LIMIT = 8


class CustomerPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100


class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer
    pagination_class = CustomerPagination
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ['name', 'company', 'status', 'created_at']

    def get_queryset(self):
        # Without an explicit ?ordering=, search results keep their rank order
        # (OrderingFilter only reorders when the param is present).
        queryset = Customer.objects.search(self.request.query_params.get('search', ''))
        tag = self.request.query_params.get('tag')
        if tag and tag.isdigit():
            queryset = queryset.filter(tags__id=tag)
        status_filter = self.request.query_params.get('status')
        if status_filter in Customer.Status.values:
            queryset = queryset.filter(status=status_filter)
        return queryset.prefetch_related('tags')

    @action(detail=False, methods=['get'])
    def suggest(self, request):
        """Search-as-you-type: the best matches for `?q=`, unpaginated.

        `fuzzy` is true when nothing matched exactly and the results come from
        the typo-tolerant fallback.
        """
        query = request.query_params.get('q', '').strip()
        if len(query) < SUGGEST_MIN_LENGTH:
            return Response({'results': [], 'fuzzy': False})
        try:
            limit = min(max(int(request.query_params.get('limit', SUGGEST_LIMIT)), 1), 20)
        except ValueError:
            limit = SUGGEST_LIMIT
        matches = list(Customer.objects.search(query)[:limit])
        return Response(
            {
                'results': CustomerSuggestionSerializer(matches, many=True).data,
                'fuzzy': bool(matches) and matches[0].fuzzy,
            }
        )


class CustomerAddressViewSet(viewsets.ViewSet):
    """
    Singleton address resource nested under a customer.
    GET/PUT/PATCH/DELETE on /customers/{customer_pk}/address/
    POST to create (same URL).
    """

    def _get_customer(self, customer_pk):
        return get_object_or_404(Customer, pk=customer_pk)

    def retrieve(self, request, customer_pk=None):
        customer = self._get_customer(customer_pk)
        address = getattr(customer, 'address', None)
        if address is None:
            return Response(status=status.HTTP_404_NOT_FOUND)
        serializer = CustomerAddressSerializer(address)
        return Response(serializer.data)

    def create(self, request, customer_pk=None):
        customer = self._get_customer(customer_pk)
        if hasattr(customer, 'address'):
            return Response(
                {'detail': 'Address already exists. Use PUT to update.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = CustomerAddressSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(customer=customer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def update(self, request, customer_pk=None):
        customer = self._get_customer(customer_pk)
        try:
            address = customer.address
        except CustomerAddress.DoesNotExist:
            # Upsert: create if it doesn't exist
            serializer = CustomerAddressSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            serializer.save(customer=customer)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        serializer = CustomerAddressSerializer(address, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def partial_update(self, request, customer_pk=None):
        customer = self._get_customer(customer_pk)
        address = get_object_or_404(CustomerAddress, customer=customer)
        serializer = CustomerAddressSerializer(address, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def destroy(self, request, customer_pk=None):
        customer = self._get_customer(customer_pk)
        address = get_object_or_404(CustomerAddress, customer=customer)
        address.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CustomerContactViewSet(viewsets.ModelViewSet):
    """Contacts nested under a customer: /customers/{customer_pk}/contacts/.
    Unpaginated (a customer has a handful)."""

    serializer_class = CustomerContactSerializer
    pagination_class = None

    def _customer(self):
        return get_object_or_404(Customer, pk=self.kwargs['customer_pk'])

    def get_queryset(self):
        return CustomerContact.objects.filter(customer_id=self.kwargs['customer_pk'])

    def list(self, request, *args, **kwargs):
        self._customer()  # 404 for an unknown customer, not an empty list
        return super().list(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(customer=self._customer())


class TagViewSet(viewsets.ModelViewSet):
    """Customer tags. Unpaginated: a handful of user-defined labels."""

    serializer_class = TagSerializer
    pagination_class = None

    def get_queryset(self):
        return Tag.objects.annotate(customer_count=Count('customers'))
