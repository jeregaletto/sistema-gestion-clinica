import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const PATRON_SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü' ]+$/;
export const PATRON_DNI = /^\d{7,8}$/;
export const PATRON_TELEFONO_BD = /^\d{6,10}$/;

/** Valida que una fecha no sea futura ni superior a 120 años de antigüedad. */
export const fechaNacimientoValida: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const fecha = control.value as Date | null;
  if (!fecha) return null;
  const hoy = new Date();
  hoy.setHours(23, 59, 59, 999);
  if (fecha > hoy) return { futura: true };
  const limite = new Date(hoy.getFullYear() - 120, hoy.getMonth(), hoy.getDate());
  return fecha < limite ? { muyAntigua: true } : null;
};

/** Valida que un array tenga al menos un elemento seleccionado. */
export const alMenosUnaEspecialidad: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const val = control.value;
  return Array.isArray(val) && val.length > 0 ? null : { minEspecialidades: true };
};

/** Valida que un campo de texto no esté vacío ni contenga solo espacios en blanco. */
export const textoRequerido: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const val = control.value;
  if (!val || typeof val !== 'string' || !val.trim()) {
    return { required: true };
  }
  return null;
};

/** Valida contraseña opcional (si se completa, mínimo 6 caracteres ignorando espacios vacíos). */
export const passwordOpcionalMinLength: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const val = control.value;
  if (!val || typeof val !== 'string' || !val.trim()) return null;
  return val.trim().length >= 6
    ? null
    : { minlength: { requiredLength: 6, actualLength: val.trim().length } };
};
