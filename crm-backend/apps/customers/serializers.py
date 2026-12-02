from rest_framework import serializers
from .models import Customer, CustomerAddress, CustomerContact, Tag


class TagSerializer(serializers.ModelSerializer):
    # Annotated by TagViewSet; absent when nested in a customer.
    customer_count = serializers.IntegerField(read_only=True, required=False)

    class Meta:
        model = Tag
        fields = ['id', 'name', 'color', 'customer_count']
        read_only_fields = ['id']

    def validate_name(self, value):
        name = ' '.join(value.split())
        if not name:
            raise serializers.ValidationError('O nome não pode estar vazio.')
        clash = Tag.objects.filter(name__iexact=name)
        if self.instance:
            clash = clash.exclude(pk=self.instance.pk)
        if clash.exists():
            raise serializers.ValidationError('Já existe uma etiqueta com este nome.')
        return name


class CustomerSerializer(serializers.ModelSerializer):
    tags = TagSerializer(many=True, read_only=True)
    # Write side: PATCH {"tag_ids": [1, 2]} replaces the customer's tags.
    tag_ids = serializers.PrimaryKeyRelatedField(
        many=True, write_only=True, required=False, source='tags', queryset=Tag.objects.all(),
    )

    class Meta:
        model = Customer
        fields = [
            'id', 'name', 'email', 'phone', 'company', 'nif', 'iban', 'decisor', 'segment',
            'status', 'tags', 'tag_ids', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class CustomerSuggestionSerializer(serializers.ModelSerializer):
    """The few fields the search-as-you-type dropdown renders."""

    class Meta:
        model = Customer
        fields = ['id', 'name', 'company', 'nif', 'email', 'phone', 'status']
        read_only_fields = fields


class CustomerAddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomerAddress
        fields = ['id', 'customer', 'street', 'postal_code', 'district', 'municipality', 'parish', 'country']
        read_only_fields = ['id', 'customer']


class CustomerContactSerializer(serializers.ModelSerializer):
    """A person who answers for the customer: a name plus a phone and/or email."""

    class Meta:
        model = CustomerContact
        fields = ['id', 'customer', 'name', 'role', 'phone', 'email', 'created_at']
        read_only_fields = ['id', 'customer', 'created_at']

    def validate_name(self, value):
        name = ' '.join(value.split())
        if not name:
            raise serializers.ValidationError('Indique o nome do contacto.')
        return name

    def validate(self, attrs):
        phone = attrs.get('phone', getattr(self.instance, 'phone', '')).strip()
        email = attrs.get('email', getattr(self.instance, 'email', '')).strip()
        # Required on create and whenever phone/email change; a PATCH that only
        # touches the name or role still saves for legacy contacts without them.
        touches_reach = self.instance is None or 'phone' in attrs or 'email' in attrs
        if touches_reach and not phone and not email:
            raise serializers.ValidationError('Indique um telefone ou um email.')
        if 'phone' in attrs:
            attrs['phone'] = phone
        if 'email' in attrs:
            attrs['email'] = email
        return attrs
