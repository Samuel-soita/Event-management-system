from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, verify_jwt_in_request
from flask_jwt_extended.exceptions import NoAuthorizationError, InvalidHeaderError, JWTDecodeError
from app.models import Notification
from app.extensions import db
from flask_cors import cross_origin

# ------------------- Blueprint -------------------
notifications_bp = Blueprint(
    'notifications',
    __name__,
    url_prefix='/api/notifications'
)

# ------------------- GET Notifications -------------------
@notifications_bp.route('/', methods=['GET', 'OPTIONS'], strict_slashes=False)
@cross_origin(origins=["http://localhost:3000", "https://event-management-system-rosy-delta.vercel.app"], supports_credentials=True)
def get_notifications():
    if request.method == 'OPTIONS':
        return '', 204

    try:
        verify_jwt_in_request(optional=False)
        current_user_id = int(get_jwt_identity())

        limit = request.args.get('limit', default=20, type=int)
        offset = request.args.get('offset', default=0, type=int)
        unread_only = request.args.get('unread_only', 'false').lower() == 'true'

        base_query = Notification.query.filter_by(user_id=current_user_id)
        if unread_only:
            base_query = base_query.filter_by(is_read=False)

        total_count = base_query.count()
        notifications = base_query.order_by(Notification.created_at.desc()).offset(offset).limit(limit).all()
        unread_count = Notification.query.filter_by(user_id=current_user_id, is_read=False).count()

        return jsonify({
            'notifications': [n.to_dict() for n in notifications],
            'total': total_count,
            'unread_count': unread_count
        }), 200

    except NoAuthorizationError:
        return jsonify({'error': 'Missing authorization token. Please log in.'}), 401
    except InvalidHeaderError:
        return jsonify({'error': 'Invalid authorization header format.'}), 401
    except JWTDecodeError:
        return jsonify({'error': 'Invalid or expired token. Please log in again.'}), 401
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Failed to fetch notifications', 'details': str(e)}), 500


# ------------------- Mark single notification as read -------------------
@notifications_bp.route('/<int:notification_id>/read', methods=['PUT', 'OPTIONS'])
@cross_origin(origins=["http://localhost:3000", "https://event-management-system-rosy-delta.vercel.app"], supports_credentials=True)
def mark_as_read(notification_id):
    if request.method == 'OPTIONS':
        return '', 204

    try:
        verify_jwt_in_request()
        current_user_id = int(get_jwt_identity())

        notification = Notification.query.filter_by(id=notification_id, user_id=current_user_id).first()
        if not notification:
            return jsonify({'error': 'Notification not found'}), 404

        notification.is_read = True
        db.session.commit()
        return jsonify({'message': 'Notification marked as read', 'notification': notification.to_dict()}), 200

    except NoAuthorizationError:
        return jsonify({'error': 'Missing authorization token. Please log in.'}), 401
    except InvalidHeaderError:
        return jsonify({'error': 'Invalid authorization header format.'}), 401
    except JWTDecodeError:
        return jsonify({'error': 'Invalid or expired token. Please log in again.'}), 401
    except Exception as e:
        db.session.rollback()
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Failed to mark notification as read', 'details': str(e)}), 500


# ------------------- Mark all notifications as read -------------------
@notifications_bp.route('/read-all', methods=['PUT', 'OPTIONS'])
@cross_origin(origins=["http://localhost:3000", "https://event-management-system-rosy-delta.vercel.app"], supports_credentials=True)
def mark_all_as_read():
    if request.method == 'OPTIONS':
        return '', 204

    try:
        verify_jwt_in_request()
        current_user_id = int(get_jwt_identity())

        Notification.query.filter_by(user_id=current_user_id, is_read=False).update({'is_read': True})
        db.session.commit()
        return jsonify({'message': 'All notifications marked as read'}), 200

    except NoAuthorizationError:
        return jsonify({'error': 'Missing authorization token. Please log in.'}), 401
    except InvalidHeaderError:
        return jsonify({'error': 'Invalid authorization header format.'}), 401
    except JWTDecodeError:
        return jsonify({'error': 'Invalid or expired token. Please log in again.'}), 401
    except Exception as e:
        db.session.rollback()
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Failed to mark all notifications as read', 'details': str(e)}), 500


# ------------------- Delete notification -------------------
@notifications_bp.route('/<int:notification_id>', methods=['DELETE', 'OPTIONS'])
@cross_origin(origins=["http://localhost:3000", "https://event-management-system-rosy-delta.vercel.app"], supports_credentials=True)
def delete_notification(notification_id):
    if request.method == 'OPTIONS':
        return '', 204

    try:
        verify_jwt_in_request()
        current_user_id = int(get_jwt_identity())

        notification = Notification.query.filter_by(id=notification_id, user_id=current_user_id).first()
        if not notification:
            return jsonify({'error': 'Notification not found'}), 404

        db.session.delete(notification)
        db.session.commit()
        return jsonify({'message': 'Notification deleted'}), 200

    except NoAuthorizationError:
        return jsonify({'error': 'Missing authorization token. Please log in.'}), 401
    except InvalidHeaderError:
        return jsonify({'error': 'Invalid authorization header format.'}), 401
    except JWTDecodeError:
        return jsonify({'error': 'Invalid or expired token. Please log in again.'}), 401
    except Exception as e:
        db.session.rollback()
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Failed to delete notification', 'details': str(e)}), 500


# ------------------- Utility: Create notification -------------------
def create_notification(user_id, title, message, type="info", related_entity_type=None, related_entity_id=None):
    try:
        notification = Notification(
            user_id=int(user_id),
            title=title,
            message=message,
            type=type,
            related_entity_type=related_entity_type,
            related_entity_id=related_entity_id
        )
        db.session.add(notification)
        db.session.commit()
        return notification
    except Exception as e:
        db.session.rollback()
        import traceback
        traceback.print_exc()
        raise