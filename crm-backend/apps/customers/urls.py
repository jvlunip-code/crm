from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import CustomerContactViewSet, CustomerViewSet, CustomerAddressViewSet, TagViewSet

router = DefaultRouter()
router.register(r'customers', CustomerViewSet)
router.register(r'tags', TagViewSet, basename='tag')

address_view = CustomerAddressViewSet.as_view({
    'get': 'retrieve',
    'post': 'create',
    'put': 'update',
    'patch': 'partial_update',
    'delete': 'destroy',
})

contact_list = CustomerContactViewSet.as_view({'get': 'list', 'post': 'create'})
contact_detail = CustomerContactViewSet.as_view({
    'get': 'retrieve',
    'put': 'update',
    'patch': 'partial_update',
    'delete': 'destroy',
})

urlpatterns = [
    path('customers/<int:customer_pk>/address/', address_view, name='customer-address'),
    path('customers/<int:customer_pk>/contacts/', contact_list, name='customer-contacts'),
    path(
        'customers/<int:customer_pk>/contacts/<int:pk>/',
        contact_detail,
        name='customer-contact-detail',
    ),
    path('', include(router.urls)),
]
