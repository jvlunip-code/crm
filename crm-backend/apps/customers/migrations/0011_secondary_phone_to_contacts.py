from django.db import migrations

# Contacts created from the old field carry this name, so the reverse
# migration can put them back.
ALT_NAME = 'Telefone alternativo'


def move_to_contacts(apps, schema_editor):
    Customer = apps.get_model('customers', 'Customer')
    CustomerContact = apps.get_model('customers', 'CustomerContact')
    CustomerContact.objects.bulk_create(
        CustomerContact(customer_id=pk, name=ALT_NAME, phone=phone.strip())
        for pk, phone in Customer.objects.exclude(secondary_phone='').values_list(
            'pk', 'secondary_phone'
        )
        # Whitespace-only values carry no number: don't make blank contacts.
        if phone.strip()
    )


def move_back(apps, schema_editor):
    Customer = apps.get_model('customers', 'Customer')
    CustomerContact = apps.get_model('customers', 'CustomerContact')
    # Only the contact that goes back into the field is removed; any other
    # "Telefone alternativo" contact of the same customer is kept.
    for contact in CustomerContact.objects.filter(name=ALT_NAME, email='', role='').order_by('pk'):
        restored = Customer.objects.filter(pk=contact.customer_id, secondary_phone='').update(
            secondary_phone=contact.phone
        )
        if restored:
            contact.delete()


class Migration(migrations.Migration):
    """The "Telefone alternativo" field becomes a contact (name + phone) in
    CustomerContact, then the column is dropped."""

    dependencies = [
        ('customers', '0010_customer_secondary_phone'),
    ]

    operations = [
        migrations.RunPython(move_to_contacts, move_back),
        migrations.RemoveField(model_name='customer', name='secondary_phone'),
    ]
