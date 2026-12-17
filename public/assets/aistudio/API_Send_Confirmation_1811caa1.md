# URL – Gửi mail

## Endpoint

**Method:** `POST`

**URL:** `https://be2026.bluejaypms.com/api/email/send-confirmation`

## Body

```json
{
  "PropertyId": 5636,
  "ReservationCode": "CT000316",
  "ImageUrl": "https://be2026.bluejaypms.com/uploads/bookings/CT000330.jpg",
  "CultureCode": "vi-VN"
}
```

## Response

```json
{
  "message": "Email is being sent."
}
```
